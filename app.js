// 地面站主应用程序 - 适配V7协议

class GroundStation {
    constructor() {
        this.serialPort = null;
        this.selectedSerialPort = null;
        this.selectedPortPath = null;
        this.reader = null;
        this.writer = null;
        this.electronPortId = null;
        this.isConnected = false;
        this.parser = new ProtocolParser();
        this.uav3D = null;
        this.logContainer = document.getElementById('logContainer');
        this.alerts = {
            lowVoltage: false,
            sensorError: false,
            communicationError: false,
            notArmed: false
        };
        this.lastDataTime = 0;
        this.communicationTimeout = null;
        this.isElectron = window.isElectron || false;
        this.debugMode = true;
        
        this.pidParamMap = {
            'pid1_roll_p': 0x0B, 'pid1_roll_i': 0x0C, 'pid1_roll_d': 0x0D,
            'pid1_pitch_p': 0x0E, 'pid1_pitch_i': 0x0F, 'pid1_pitch_d': 0x10,
            'pid1_yaw_p': 0x11, 'pid1_yaw_i': 0x12, 'pid1_yaw_d': 0x13,
            'pid3_roll_p': 0x14, 'pid3_roll_i': 0x15, 'pid3_roll_d': 0x16,
            'pid3_pitch_p': 0x17, 'pid3_pitch_i': 0x18, 'pid3_pitch_d': 0x19,
            'pid3_yaw_p': 0x1A, 'pid3_yaw_i': 0x1B, 'pid3_yaw_d': 0x1C
        };
        this.pidReadIndex = 0;
        this.pidReadQueue = [];
        this.pidReadCallback = null;
        this.deviceInfoReadQueue = [];
        this.deviceInfoCallback = null;
        this.allParamsReadQueue = [];
        this.allParamsCallback = null;
        this.allParamsTimeout = null;
        
        this.dataMonitor = {
            rxCount: 0,
            txCount: 0,
            frameCount: 0,
            errorCount: 0,
            monitorPaused: false,
            showHex: true,
            showParsed: true,
            rxDisplay: null,
            txDisplay: null,
            parsedDisplay: null
        };
        
        this.waveformConfig = {
            waveformPaused: false,
            waveformData: {
                userData: [],
                roll: [], pitch: [], yaw: [],
                accX: [], accY: [], accZ: [],
                gyroX: [], gyroY: [], gyroZ: [],
                shock: [],
                magX: [], magY: [], magZ: [],
                altitude: [],
                altitudeFu: [],
                temperature: [],
                barStatus: [],
                magStatus: []
            },
            waveformMaxPoints: 200,
            selectedWaveforms: [],
            waveformCanvas: null,
            waveformContext: null
        };
        
        this.init();
    }

    async init() {
        this.log('地面站软件启动成功 (V7协议)', 'info');
        
        console.log('isElectron:', this.isElectron);
        console.log('window.isElectron:', window.isElectron);
        console.log('window.electronSerial:', window.electronSerial);

        if (this.isElectron) {
            this.log('运行环境: Electron桌面应用', 'info');
            if (!window.electronSerial) {
                this.log('错误: electronSerial API未加载', 'error');
            } else {
                this.log('electronSerial API已加载', 'success');
            }
            this.setupElectronSerialCallbacks();
        } else {
            if (!('serial' in navigator)) {
                this.log('错误: 浏览器不支持Web Serial API,请使用Chrome或Edge浏览器', 'error');
                alert('您的浏览器不支持Web Serial API!\n请使用Chrome 89+或Edge 89+浏览器。');
                return;
            }
            this.log('运行环境: Web浏览器', 'info');
        }

        // 3D初始化延迟到切换标签页时
        this.uav3DInitialized = false;
        this.attitudeIndicator = null;

        this.bindEvents();
        this.setupProtocolCallbacks();
        this.initMonitor();
        this.initPIDTable();
        this.initWaveform();
        await this.refreshPorts();
        this.log('就绪: 请选择串口并连接', 'info');
    }

    initMonitor() {
        this.dataMonitor.rxDisplay = document.getElementById('rxDisplay');
        this.dataMonitor.txDisplay = document.getElementById('txDisplay');
        this.dataMonitor.parsedDisplay = document.getElementById('parsedDisplay');
        
        document.getElementById('clearMonitorBtn')?.addEventListener('click', () => {
            if (this.dataMonitor.rxDisplay) this.dataMonitor.rxDisplay.textContent = '';
            if (this.dataMonitor.txDisplay) this.dataMonitor.txDisplay.textContent = '';
            if (this.dataMonitor.parsedDisplay) this.dataMonitor.parsedDisplay.innerHTML = '<div class="parsed-item">等待数据...</div>';
            this.dataMonitor.rxCount = 0;
            this.dataMonitor.txCount = 0;
            this.dataMonitor.frameCount = 0;
            this.dataMonitor.errorCount = 0;
            this.updateMonitorStats();
        });
        
        document.getElementById('pauseMonitorBtn')?.addEventListener('click', (e) => {
            this.dataMonitor.monitorPaused = !this.dataMonitor.monitorPaused;
            e.target.textContent = this.dataMonitor.monitorPaused ? '继续' : '暂停';
        });
        
        document.getElementById('showHexBtn')?.addEventListener('change', (e) => {
            this.dataMonitor.showHex = e.target.checked;
        });
        
        document.getElementById('showParsedBtn')?.addEventListener('change', (e) => {
            this.dataMonitor.showParsed = e.target.checked;
        });
        
        document.getElementById('txSendBtn')?.addEventListener('click', () => {
            this.sendManualData();
        });
        
        document.getElementById('txInput')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendManualData();
        });
    }

    initWaveform() {
        // 初始化主画布
        this.waveformConfig.waveformCanvas = document.getElementById('waveformMain');
        if (this.waveformConfig.waveformCanvas) {
            this.waveformConfig.waveformContext = this.waveformConfig.waveformCanvas.getContext('2d');
            console.log('波形画布初始化成功');
        } else {
            console.error('未找到波形画布元素');
        }
        
        // 绑定波形选择复选框
        const checkboxes = document.querySelectorAll('#waveformCheckboxList input[type="checkbox"]');
        if (checkboxes.length > 0) {
            console.log('找到', checkboxes.length, '个波形选择复选框');
            checkboxes.forEach(checkbox => {
                checkbox.addEventListener('change', (e) => {
                    this.updateWaveformSelection();
                });
            });
        } else {
            console.error('未找到波形选择复选框');
        }
        
        // 绑定按钮事件
        document.getElementById('clearWaveformBtn')?.addEventListener('click', () => {
            console.log('清空波形数据');
            // 清空所有波形数据
            for (const key in this.waveformConfig.waveformData) {
                this.waveformConfig.waveformData[key] = [];
            }
            this.drawWaveforms();
        });
        
        document.getElementById('refreshWaveformBtn')?.addEventListener('click', () => {
            console.log('刷新波形显示');
            // 重新调整画布大小并绘制波形
            this.resizeWaveformCanvas();
        });
        
        document.getElementById('pauseWaveformBtn')?.addEventListener('click', (e) => {
            this.waveformConfig.waveformPaused = !this.waveformConfig.waveformPaused;
            e.target.textContent = this.waveformConfig.waveformPaused ? '继续' : '暂停';
            console.log('波形显示', this.waveformConfig.waveformPaused ? '暂停' : '继续');
        });
        
        // 调整画布大小
        window.addEventListener('resize', () => this.resizeWaveformCanvas());
        setTimeout(() => this.resizeWaveformCanvas(), 100);
        
        // 初始化波形选择
        this.updateWaveformSelection();
    }

    resizeWaveformCanvas() {
        const canvas = this.waveformConfig.waveformCanvas;
        if (canvas && canvas.parentElement) {
            const rect = canvas.parentElement.getBoundingClientRect();
            canvas.width = rect.width;
            canvas.height = rect.height;
            console.log('调整画布大小:', canvas.width, 'x', canvas.height);
            this.drawWaveforms();
        }
    }

    updateWaveformSelection() {
        // 获取选中的波形
        const checkboxes = document.querySelectorAll('#waveformCheckboxList input[type="checkbox"]:checked');
        const selectedWaveforms = [];
        
        // 颜色映射表，与HTML中的色块颜色一致
        const colorMap = {
            'userData': '#ef4444',
            'roll': '#22c55e',
            'pitch': '#3b82f6',
            'yaw': '#f59e0b',
            'accX': '#8b5cf6',
            'accY': '#ec4899',
            'accZ': '#10b981',
            'gyroX': '#3b82f6',
            'gyroY': '#f59e0b',
            'gyroZ': '#8b5cf6',
            'shock': '#ec4899',
            'magX': '#10b981',
            'magY': '#3b82f6',
            'magZ': '#f59e0b',
            'altitude': '#8b5cf6',
            'altitudeFu': '#10b981',
            'temperature': '#ec4899',
            'barStatus': '#10b981',
            'magStatus': '#3b82f6'
        };
        
        checkboxes.forEach((checkbox, index) => {
            const type = checkbox.value;
            let label = type;
            
            // 根据类型设置标签
            switch(type) {
                case 'userData': label = 'UserData_20'; break;
                case 'roll': label = 'FC_ATT_ROL'; break;
                case 'pitch': label = 'FC_ATT_PIT'; break;
                case 'yaw': label = 'FC_ATT_YAW'; break;
                case 'accX': label = 'FC_ACC_X'; break;
                case 'accY': label = 'FC_ACC_Y'; break;
                case 'accZ': label = 'FC_ACC_Z'; break;
                case 'gyroX': label = 'FC_GYR_X'; break;
                case 'gyroY': label = 'FC_GYR_Y'; break;
                case 'gyroZ': label = 'FC_GYR_Z'; break;
                case 'shock': label = 'FC_STA_Shock'; break;
                case 'magX': label = 'FC_MAG_X'; break;
                case 'magY': label = 'FC_MAG_Y'; break;
                case 'magZ': label = 'FC_MAG_Z'; break;
                case 'altitude': label = 'FC_ALT_BAR'; break;
                case 'altitudeFu': label = 'FC_ALT_FU'; break;
                case 'temperature': label = 'FC_SenserTMP'; break;
                case 'barStatus': label = 'FC_STA_BAR'; break;
                case 'magStatus': label = 'FC_STA_MAG'; break;
            }
            
            selectedWaveforms.push({
                id: `waveform${index + 1}`,
                type: type,
                label: label,
                color: colorMap[type] || '#ef4444' // 使用映射的颜色，默认红色
            });
        });
        
        // 更新选中的波形
        this.waveformConfig.selectedWaveforms = selectedWaveforms;
        console.log('选中的波形:', selectedWaveforms.map(w => w.label));
        console.log('波形颜色:', selectedWaveforms.map(w => ({ label: w.label, color: w.color })));
        this.drawWaveforms();
    }

    updateWaveformLegend() {
        const legendContainer = document.getElementById('waveformLegend');
        if (!legendContainer) return;
        
        legendContainer.innerHTML = '';
        
        this.waveformConfig.selectedWaveforms.forEach((waveform, index) => {
            if (waveform.type !== 'none') {
                const item = document.createElement('div');
                item.className = 'waveform-legend-item';
                item.innerHTML = `
                    <span class="waveform-legend-color" style="background: ${waveform.color}"></span>
                    <span class="waveform-legend-label">${waveform.label}:</span>
                    <span class="waveform-legend-value" id="waveform${index + 1}Value">0</span>
                `;
                legendContainer.appendChild(item);
            }
        });
    }

    updateMonitorStats() {
        const rxEl = document.getElementById('rxCount');
        const txEl = document.getElementById('txCount');
        const frameEl = document.getElementById('frameCount');
        const errorEl = document.getElementById('errorCount');
        
        if (rxEl) rxEl.textContent = this.dataMonitor.rxCount;
        if (txEl) txEl.textContent = this.dataMonitor.txCount;
        if (frameEl) frameEl.textContent = this.dataMonitor.frameCount;
        if (errorEl) errorEl.textContent = this.dataMonitor.errorCount;
    }

    addRxData(data) {
        if (this.dataMonitor.monitorPaused || !this.dataMonitor.rxDisplay) return;
        
        this.dataMonitor.rxCount += data.length;
        this.updateMonitorStats();
        
        if (this.dataMonitor.showHex) {
            const hexData = data.map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
            const line = `[${new Date().toLocaleTimeString()}] ${hexData}\n`;
            this.dataMonitor.rxDisplay.textContent += line;
            this.dataMonitor.rxDisplay.scrollTop = this.dataMonitor.rxDisplay.scrollHeight;
            
            if (this.dataMonitor.rxDisplay.textContent.length > 50000) {
                this.dataMonitor.rxDisplay.textContent = this.dataMonitor.rxDisplay.textContent.slice(-30000);
            }
        }
    }

    addTxData(data) {
        if (!this.dataMonitor.txDisplay) return;
        
        this.dataMonitor.txCount += data.length;
        this.updateMonitorStats();
        
        const hexData = data.map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
        const line = `[${new Date().toLocaleTimeString()}] ${hexData}\n`;
        this.dataMonitor.txDisplay.textContent += line;
        this.dataMonitor.txDisplay.scrollTop = this.dataMonitor.txDisplay.scrollHeight;
    }

    addParsedData(text, type = 'info') {
        if (!this.dataMonitor.showParsed || !this.dataMonitor.parsedDisplay) return;
        
        const item = document.createElement('div');
        item.className = `parsed-item ${type}`;
        item.textContent = `[${new Date().toLocaleTimeString()}] ${text}`;
        
        if (this.dataMonitor.parsedDisplay.children.length === 1 && this.dataMonitor.parsedDisplay.children[0].textContent === '等待数据...') {
            this.dataMonitor.parsedDisplay.innerHTML = '';
        }
        
        this.dataMonitor.parsedDisplay.appendChild(item);
        this.dataMonitor.parsedDisplay.scrollTop = this.dataMonitor.parsedDisplay.scrollHeight;
        
        if (this.dataMonitor.parsedDisplay.children.length > 100) {
            this.dataMonitor.parsedDisplay.removeChild(this.dataMonitor.parsedDisplay.firstChild);
        }
    }

    sendManualData() {
        const input = document.getElementById('txInput');
        if (!input || !this.isConnected) return;
        
        const hexStr = input.value.trim().replace(/\s+/g, ' ');
        if (!hexStr) return;
        
        try {
            const bytes = hexStr.split(' ').map(h => parseInt(h, 16));
            if (bytes.some(isNaN)) {
                this.log('无效的HEX数据', 'error');
                return;
            }
            
            const data = new Uint8Array(bytes);
            this.sendData(data);
            this.addTxData(Array.from(data));
            this.log(`发送数据: ${hexStr}`, 'info');
        } catch (error) {
            this.log('数据格式错误: ' + error.message, 'error');
        }
    }

    updateWaveform(data) {
        if (this.waveformConfig.waveformPaused) return;
        
        console.log('收到波形数据:', data);
        
        // 更新各种数据的波形
        if (data.userData !== undefined) this.addWaveformData('userData', data.userData);
        if (data.roll !== undefined) this.addWaveformData('roll', data.roll);
        if (data.pitch !== undefined) this.addWaveformData('pitch', data.pitch);
        if (data.yaw !== undefined) this.addWaveformData('yaw', data.yaw);
        if (data.accX !== undefined) this.addWaveformData('accX', data.accX);
        if (data.accY !== undefined) this.addWaveformData('accY', data.accY);
        if (data.accZ !== undefined) this.addWaveformData('accZ', data.accZ);
        if (data.gyroX !== undefined) this.addWaveformData('gyroX', data.gyroX);
        if (data.gyroY !== undefined) this.addWaveformData('gyroY', data.gyroY);
        if (data.gyroZ !== undefined) this.addWaveformData('gyroZ', data.gyroZ);
        if (data.shock !== undefined) this.addWaveformData('shock', data.shock);
        if (data.magX !== undefined) this.addWaveformData('magX', data.magX);
        if (data.magY !== undefined) this.addWaveformData('magY', data.magY);
        if (data.magZ !== undefined) this.addWaveformData('magZ', data.magZ);
        if (data.altitude !== undefined) this.addWaveformData('altitude', data.altitude);
        if (data.altitudeFu !== undefined) this.addWaveformData('altitudeFu', data.altitudeFu);
        if (data.temperature !== undefined) this.addWaveformData('temperature', data.temperature);
        if (data.barStatus !== undefined) this.addWaveformData('barStatus', data.barStatus);
        if (data.magStatus !== undefined) this.addWaveformData('magStatus', data.magStatus);
        
        // 确保绘制波形
        this.drawWaveforms();
    }

    addWaveformData(type, value) {
        if (this.waveformConfig.waveformData[type]) {
            this.waveformConfig.waveformData[type].push(value);
            if (this.waveformConfig.waveformData[type].length > this.waveformConfig.waveformMaxPoints) {
                this.waveformConfig.waveformData[type].shift();
            }
            console.log('添加波形数据:', type, '值:', value, '当前长度:', this.waveformConfig.waveformData[type].length);
        } else {
            console.error('未知的波形类型:', type);
        }
    }

    drawWaveforms() {
        const ctx = this.waveformConfig.waveformContext;
        const canvas = this.waveformConfig.waveformCanvas;
        
        if (!ctx || !canvas) {
            console.error('画布未初始化:', { ctx: !!ctx, canvas: !!canvas });
            return;
        }
        
        const width = canvas.width;
        const height = canvas.height;
        
        if (width === 0 || height === 0) {
            console.error('画布尺寸为0，无法绘制');
            return;
        }
        
        console.log('开始绘制波形，画布尺寸:', width, 'x', height);
        
        // 清空画布
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, width, height);
        
        // 绘制网格
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        
        // 水平线
        for (let i = 0; i <= 4; i++) {
            const y = (height / 4) * i;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }
        
        // 垂直线
        for (let i = 0; i <= 10; i++) {
            const x = (width / 10) * i;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
        }
        
        console.log('选中的波形数量:', this.waveformConfig.selectedWaveforms.length);
        
        // 绘制选中的波形
        this.waveformConfig.selectedWaveforms.forEach((waveform, index) => {
            const data = this.waveformConfig.waveformData[waveform.type];
            console.log('绘制波形:', waveform.label, '数据长度:', data ? data.length : 0);
            
            if (data && data.length >= 2) {
                this.drawSingleWaveform(ctx, width, height, data, waveform.color, waveform.label);
            } else {
                console.log('波形数据不足:', waveform.label, '长度:', data ? data.length : 0);
            }
        });
    }

    drawSingleWaveform(ctx, width, height, data, color, label) {
        let min = Math.min(...data);
        let max = Math.max(...data);
        
        if (min === max) {
            min -= 1;
            max += 1;
        }
        
        const range = max - min;
        
        console.log('绘制波形细节:', label, '最小值:', min, '最大值:', max, '范围:', range);
        
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        for (let i = 0; i < data.length; i++) {
            const x = (i / (this.waveformConfig.waveformMaxPoints - 1)) * width;
            const y = height - ((data[i] - min) / range) * height;
            
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        
        ctx.stroke();
        
        console.log('波形绘制完成:', label);
    }

    setupElectronSerialCallbacks() {
        window.electronSerial.onData((data) => {
            if (data.portId === this.electronPortId) {
                // 添加到监控显示
                this.addRxData(data.data);
                
                for (let i = 0; i < data.data.length; i++) {
                    this.parser.parseByte(data.data[i]);
                }
            }
        });

        window.electronSerial.onError((data) => {
            if (data.portId === this.electronPortId) {
                this.log('串口错误: ' + data.error, 'error');
            }
        });

        window.electronSerial.onClose((data) => {
            if (data.portId === this.electronPortId) {
                this.isConnected = false;
                this.electronPortId = null;
                this.updateConnectionStatus(false);
                this.log('串口已断开', 'warning');
            }
        });
    }

    setupProtocolCallbacks() {
        window.updateEulerData = (data) => this.updateEulerData(data);
        window.updateIMUData = (data) => this.updateIMUData(data);
        window.updateMagBarTempData = (data) => this.updateMagBarTempData(data);
        window.updateAltitudeData = (data) => this.updateAltitudeData(data);
        window.updateFlyModeData = (data) => this.updateFlyModeData(data);
        window.updatePowerData = (data) => this.updatePowerData(data);
        window.updatePWMData = (data) => this.updatePWMData(data);
        window.updateGPSData = (data) => this.updateGPSData(data);
        window.updateRCData = (data) => this.updateRCData(data);
        window.updateSpeedData = (data) => this.updateSpeedData(data);
        window.updateModuleStatusData = (data) => this.updateModuleStatusData(data);
        window.checkCommunicationStatus = (lastTime) => this.checkCommunicationStatus(lastTime);
        window.updateLogString = (data) => this.updateLogString(data);
        window.updateLogValue = (data) => this.updateLogValue(data);
        window.onParamResponse = (data) => this.onParamResponse(data);
        window.onCheckFrame = (data) => this.onCheckFrame(data);
    }

    bindEvents() {
        document.getElementById('refreshPorts').addEventListener('click', () => this.refreshPorts());
        document.getElementById('connectBtn').addEventListener('click', () => this.toggleConnection());

        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e));
        });

        document.getElementById('readAllParamsBtn').addEventListener('click', () => this.readAllParams());
        document.getElementById('writeAllParamsBtn').addEventListener('click', () => this.writeAllParams());
        document.getElementById('clearAllParamsBtn').addEventListener('click', () => this.clearAllParams());
        document.getElementById('saveParamsToFileBtn').addEventListener('click', () => this.saveParamsToFile());
        document.getElementById('saveSelectedParamsBtn').addEventListener('click', () => this.saveSelectedParamsToFile());
        document.getElementById('loadParamsFromFileBtn').addEventListener('click', () => this.loadParamsFromFile());

        document.querySelectorAll('.calib-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const cmd = parseInt(e.target.dataset.cmd);
                this.sendCalibrationCommand(cmd);
            });
        });

        document.getElementById('armBtn').addEventListener('click', () => this.arm());
        document.getElementById('disarmBtn').addEventListener('click', () => this.disarm());

        document.getElementById('readFlyModeBtn').addEventListener('click', () => this.readFlyMode());
        document.getElementById('writeFlyModeBtn').addEventListener('click', () => this.writeFlyMode());

        document.getElementById('readParamBtn').addEventListener('click', () => this.readParam());
        document.getElementById('writeParamBtn').addEventListener('click', () => this.writeParam());
        document.getElementById('readDeviceInfoBtn').addEventListener('click', () => this.readDeviceInfo());
    }

    async refreshPorts() {
        const portSelect = document.getElementById('portSelect');
        portSelect.innerHTML = '<option value="">正在扫描串口...</option>';

        console.log('refreshPorts called, isElectron:', this.isElectron);
        console.log('window.electronSerial:', window.electronSerial);

        try {
            if (this.isElectron) {
                if (!window.electronSerial) {
                    this.log('错误: electronSerial API不可用', 'error');
                    portSelect.innerHTML = '<option value="">API不可用</option>';
                    return;
                }
                
                this.log('正在扫描串口...', 'info');
                const ports = await window.electronSerial.listPorts();
                console.log('Ports returned:', ports);
                
                portSelect.innerHTML = '<option value="">请选择串口</option>';
                
                if (!ports || ports.length === 0) {
                    this.log('未检测到可用串口', 'warning');
                    portSelect.innerHTML = '<option value="">未检测到串口</option>';
                    return;
                }

                ports.forEach(port => {
                    const option = document.createElement('option');
                    option.value = port.path;
                    option.textContent = `${port.path}${port.manufacturer ? ' - ' + port.manufacturer : ''}`;
                    portSelect.appendChild(option);
                });

                this.log(`检测到 ${ports.length} 个串口`, 'success');
            } else {
                this.log('请在弹出的对话框中选择串口设备...', 'info');
                const selectedPort = await navigator.serial.requestPort();

                portSelect.innerHTML = '';
                const option = document.createElement('option');
                option.value = 'selected';
                option.text = '已选择设备 (点击连接)';
                option.selected = true;
                portSelect.appendChild(option);

                this.selectedSerialPort = selectedPort;
                this.log('串口设备已选择,请设置波特率后点击连接', 'success');
            }
        } catch (error) {
            if (error.name === 'NotFoundError') {
                this.log('未选择任何设备', 'warning');
            } else {
                this.log('选择设备失败: ' + error.message, 'error');
            }
            portSelect.innerHTML = '<option value="">请选择串口 (点击刷新)</option>';
        }
    }

    async toggleConnection() {
        if (this.isConnected) {
            await this.disconnect();
        } else {
            await this.connect();
        }
    }

    async connect() {
        const baudRate = parseInt(document.getElementById('baudRate').value);

        if (this.isElectron) {
            const portPath = document.getElementById('portSelect').value;
            if (!portPath) {
                this.log('请先选择串口', 'warning');
                return;
            }

            try {
                const result = await window.electronSerial.openPort(portPath, baudRate);
                
                if (result.error) {
                    this.log('串口连接失败: ' + result.error, 'error');
                    return;
                }

                this.electronPortId = result.portId;
                this.selectedPortPath = portPath;
                this.isConnected = true;
                this.updateConnectionStatus(true);
                this.log(`串口连接成功: ${portPath} @ ${baudRate} bps`, 'success');

            } catch (error) {
                this.log('串口连接失败: ' + error.message, 'error');
            }
        } else {
            if (!this.selectedSerialPort) {
                this.log('请先点击"刷新"按钮选择串口设备', 'warning');
                return;
            }

            this.serialPort = this.selectedSerialPort;

            try {
                await this.serialPort.open({ baudRate: baudRate });
                this.reader = this.serialPort.readable.getReader();
                this.writer = this.serialPort.writable.getWriter();

                this.isConnected = true;
                this.updateConnectionStatus(true);
                this.log(`串口连接成功: ${baudRate} bps`, 'success');

                this.readLoop();

            } catch (error) {
                this.log('串口连接失败: ' + error.message, 'error');
                this.isConnected = false;
                this.updateConnectionStatus(false);
            }
        }
    }

    async disconnect() {
        try {
            if (this.communicationTimeout) {
                clearTimeout(this.communicationTimeout);
                this.communicationTimeout = null;
            }

            this.isConnected = false;

            if (this.isElectron) {
                if (this.electronPortId) {
                    await window.electronSerial.closePort(this.electronPortId);
                    this.electronPortId = null;
                }
            } else {
                if (this.reader) {
                    try { await this.reader.cancel(); } catch (e) {}
                }
                if (this.writer) {
                    try { await this.writer.close(); } catch (e) {}
                }
                if (this.serialPort) {
                    try { await this.serialPort.close(); } catch (e) {}
                }
            }

            this.updateConnectionStatus(false);
            this.log('串口已断开', 'info');
        } catch (error) {
            this.log('断开串口时发生错误: ' + error.message, 'warning');
            this.isConnected = false;
            this.updateConnectionStatus(false);
        }
    }

    async readLoop() {
        while (this.isConnected && this.reader) {
            try {
                const { value, done } = await this.reader.read();
                if (done) break;

                // 添加到监控显示
                this.addRxData(Array.from(value));

                for (let i = 0; i < value.length; i++) {
                    this.parser.parseByte(value[i]);
                }
            } catch (error) {
                if (this.isConnected) {
                    this.log('数据读取错误: ' + error.message, 'error');
                }
                break;
            }
        }
    }

    async sendData(data) {
        if (!this.isConnected) {
            this.log('错误: 串口未连接', 'error');
            return false;
        }

        try {
            if (this.isElectron) {
                const result = await window.electronSerial.write(this.electronPortId, Array.from(data));
                if (result.success) {
                    this.lastDataTime = Date.now();
                }
                return result.success;
            } else {
                if (!this.writer) {
                    this.log('错误: 串口写入器未初始化', 'error');
                    return false;
                }
                await this.writer.write(data);
                this.lastDataTime = Date.now();
                return true;
            }
        } catch (error) {
            this.log('发送数据失败: ' + error.message, 'error');
            return false;
        }
    }

    switchTab(event) {
        const tabId = event.target.dataset.tab;

        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        event.target.classList.add('active');

        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        document.getElementById(tabId + 'Tab').classList.add('active');
        
        // 切换到飞控状态页面时，初始化3D和姿态仪
        if (tabId === 'status' && !this.uav3DInitialized) {
            this.uav3DInitialized = true;
            setTimeout(() => {
                try {
                    this.uav3D = new UAV3DVisualizer('uav3dContainer');
                    this.log('3D姿态可视化初始化成功', 'success');
                    
                    // 绑定螺旋桨开关按钮
                    const toggleBtn = document.getElementById('togglePropellersBtn');
                    if (toggleBtn) {
                        toggleBtn.addEventListener('click', () => {
                            if (this.uav3D) {
                                const spinning = this.uav3D.togglePropellers();
                                toggleBtn.textContent = `螺旋桨: ${spinning ? '开' : '关'}`;
                            }
                        });
                    }
                } catch (error) {
                    this.log('3D初始化失败: ' + error.message, 'error');
                    console.error('3D初始化错误:', error);
                }
                
                try {
                    this.attitudeIndicator = new AttitudeIndicator('attitudeIndicator');
                    this.log('姿态仪表初始化成功', 'success');
                } catch (error) {
                    this.log('姿态仪表初始化失败: ' + error.message, 'error');
                    console.error('姿态仪表初始化错误:', error);
                }
            }, 100);
        }
        
        // 切换到波形页面时，重新调整画布大小
        if (tabId === 'waveform') {
            setTimeout(() => this.resizeWaveformCanvases(), 100);
        }
    }

    updateConnectionStatus(connected) {
        const statusDot = document.querySelector('.status-dot');
        const statusText = document.querySelector('.status-text');
        const connectBtn = document.getElementById('connectBtn');

        if (connected) {
            statusDot.classList.remove('disconnected');
            statusDot.classList.add('connected');
            statusText.textContent = '已连接';
            connectBtn.textContent = '断开';
            connectBtn.classList.remove('btn-primary');
            connectBtn.classList.add('btn-danger');
        } else {
            statusDot.classList.remove('connected');
            statusDot.classList.add('disconnected');
            statusText.textContent = '未连接';
            connectBtn.textContent = '连接';
            connectBtn.classList.remove('btn-danger');
            connectBtn.classList.add('btn-primary');
        }
    }

    updateEulerData(data) {
        document.getElementById('rollValue').textContent = data.roll.toFixed(2) + '°';
        document.getElementById('pitchValue').textContent = data.pitch.toFixed(2) + '°';
        document.getElementById('yawValue').textContent = data.yaw.toFixed(2) + '°';

        if (this.uav3D) {
            this.uav3D.setAttitude(data.roll, data.pitch, data.yaw);
        }
        
        if (this.attitudeIndicator) {
            this.attitudeIndicator.setAttitude(data.roll, data.pitch, data.yaw);
        }
        
        this.updateWaveform({
            roll: data.roll,
            pitch: data.pitch,
            yaw: data.yaw
        });
    }

    updateIMUData(data) {
        document.getElementById('accX').textContent = data.accX;
        document.getElementById('accY').textContent = data.accY;
        document.getElementById('accZ').textContent = data.accZ;
        document.getElementById('gyroX').textContent = data.gyrX;
        document.getElementById('gyroY').textContent = data.gyrY;
        document.getElementById('gyroZ').textContent = data.gyrZ;
        
        this.updateWaveform({
            accX: data.accX,
            accY: data.accY,
            accZ: data.accZ,
            gyroX: data.gyrX,
            gyroY: data.gyrY,
            gyroZ: data.gyrZ
        });
    }

    updateMagBarTempData(data) {
        document.getElementById('magX').textContent = data.magX;
        document.getElementById('magY').textContent = data.magY;
        document.getElementById('magZ').textContent = data.magZ;
        document.getElementById('altitudeValue').textContent = (data.altBar / 100).toFixed(2) + ' m';
        
        this.updateWaveform({
            magX: data.magX,
            magY: data.magY,
            magZ: data.magZ,
            altitude: data.altBar / 100
        });
    }

    updateAltitudeData(data) {
        document.getElementById('altitudeValue').textContent = (data.altFu / 100).toFixed(2) + ' m';
        
        this.updateWaveform({
            altitudeFu: data.altFu / 100
        });
    }

    updateFlyModeData(data) {
        const flyModes = ['待机', '手动', '定高', '自动', '返航', '悬停'];
        document.getElementById('flyModeValue').textContent = flyModes[data.mode] || '未知';

        const armedBadge = document.getElementById('armedValue');
        armedBadge.textContent = data.locked ? '已加锁' : '已解锁';
        armedBadge.className = 'value status-badge ' + (data.locked ? 'disarmed' : 'armed');
    }

    updatePowerData(data) {
        document.getElementById('voltageValue').textContent = data.voltage.toFixed(2) + ' V';
        document.getElementById('currentValue').textContent = data.current.toFixed(2) + ' A';

        const batteryStatus = document.getElementById('batteryStatus');
        if (data.voltage < 10.5) {
            batteryStatus.textContent = '严重';
            batteryStatus.className = 'value status-badge danger';
            this.alerts.lowVoltage = true;
        } else if (data.voltage < 11.0) {
            batteryStatus.textContent = '警告';
            batteryStatus.className = 'value status-badge warning';
            this.alerts.lowVoltage = true;
        } else {
            batteryStatus.textContent = '正常';
            batteryStatus.className = 'value status-badge normal';
            this.alerts.lowVoltage = false;
        }
        this.updateAlerts();
        
        this.updateWaveform({
            voltage: data.voltage,
            current: data.current
        });
    }

    updatePWMData(data) {
        for (let i = 0; i < 8; i++) {
            const pwm = data.pwm[i];
            const percentage = Math.min((pwm / 2000) * 100, 100);
            const bar = document.getElementById(`moto${i + 1}`);
            const value = document.getElementById(`moto${i + 1}Value`);
            if (bar) bar.style.width = percentage + '%';
            if (value) value.textContent = pwm;
        }
        
        this.updateWaveform({
            moto1: data.pwm[0],
            moto2: data.pwm[1],
            moto3: data.pwm[2],
            moto4: data.pwm[3],
            moto5: data.pwm[4],
            moto6: data.pwm[5],
            moto7: data.pwm[6],
            moto8: data.pwm[7]
        });
    }

    updateGPSData(data) {
        document.getElementById('gpsLat').textContent = data.gpsLat.toFixed(6) + '°';
        document.getElementById('gpsLon').textContent = data.gpsLng.toFixed(6) + '°';
        document.getElementById('gpsAlt').textContent = (data.gpsAlt / 100).toFixed(2) + ' m';
        document.getElementById('gpsSatCount').textContent = data.gpsSNum;

        const fixTypeBadge = document.getElementById('gpsFixType');
        const fixTypes = ['无定位', '无定位', '2D定位', '3D定位'];
        fixTypeBadge.textContent = fixTypes[data.gpsFixSta] || '未知';

        if (data.gpsFixSta === 0) {
            fixTypeBadge.className = 'value status-badge warning';
        } else if (data.gpsFixSta === 3) {
            fixTypeBadge.className = 'value status-badge normal';
        } else {
            fixTypeBadge.className = 'value status-badge warning';
        }
    }

    updateRCData(data) {
        console.log('遥控器数据:', data);
    }

    updateSpeedData(data) {
        console.log('速度数据:', data);
    }

    updateModuleStatusData(data) {
        console.log('模块状态:', data);
    }

    updateLogString(data) {
        const colors = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6'];
        this.log(data.str, colors[data.color] || '#10b981');
    }

    updateLogValue(data) {
        this.log(`${data.str}: ${data.val}`, 'info');
    }

    checkCommunicationStatus(lastTime) {
        const currentTime = Date.now();
        const timeDiff = currentTime - lastTime;

        if (timeDiff > 2000) {
            if (!this.alerts.communicationError) {
                this.alerts.communicationError = true;
                this.updateAlerts();
                this.log('警告: 通信中断', 'warning');
            }
        } else {
            if (this.alerts.communicationError) {
                this.alerts.communicationError = false;
                this.updateAlerts();
                this.log('通信已恢复', 'info');
            }
        }

        if (this.communicationTimeout) {
            clearTimeout(this.communicationTimeout);
        }

        this.communicationTimeout = setTimeout(() => {
            this.checkCommunicationStatus(lastTime);
        }, 1000);
    }

    updateAlerts() {
        const container = document.getElementById('alertContainer');
        container.innerHTML = '';

        let hasAlert = false;

        if (this.alerts.communicationError) {
            this.addAlert('danger', '📡', '通信中断 - 未收到飞控数据');
            hasAlert = true;
        }

        if (this.alerts.lowVoltage) {
            this.addAlert('warning', '🔋', '电池电压过低');
            hasAlert = true;
        }

        if (this.alerts.sensorError) {
            this.addAlert('danger', '📡', '传感器数据异常');
            hasAlert = true;
        }

        if (this.alerts.notArmed) {
            this.addAlert('info', '🔒', '飞控已加锁,请解锁后起飞');
            hasAlert = true;
        }

        if (!hasAlert) {
            container.innerHTML = '<div class="alert-item none">✅ 系统正常,无告警</div>';
        }
    }

    addAlert(type, icon, message) {
        const container = document.getElementById('alertContainer');
        const alertItem = document.createElement('div');
        alertItem.className = `alert-item ${type}`;
        alertItem.innerHTML = `<span class="alert-icon">${icon}</span><span>${message}</span>`;
        container.appendChild(alertItem);
    }

    onParamResponse(data) {
        const { paramId, paramVal } = data;
        const paramIdHex = '0x' + paramId.toString(16).toUpperCase().padStart(2, '0');
        
        this.addParsedData(`参数返回: ID=${paramIdHex}, 值=${paramVal}`, 'success');
        this.lastDataTime = Date.now();
        
        if (this.alerts.communicationError) {
            this.alerts.communicationError = false;
            this.updateAlerts();
        }
        
        if (this.pidReadTimeout) {
            clearTimeout(this.pidReadTimeout);
            this.pidReadTimeout = null;
        }
        
        if (this.allParamsTimeout) {
            clearTimeout(this.allParamsTimeout);
            this.allParamsTimeout = null;
        }
        
        if (this.allParamsReadQueue && this.allParamsReadQueue.length > 0 && this.allParamsCallback) {
            const expectedId = this.allParamsReadQueue[0];
            if (paramId === expectedId) {
                this.allParamsReadQueue.shift();
                this.allParamsCallback(paramId, paramVal);
                
                if (this.allParamsReadQueue.length === 0) {
                    this.allParamsCallback = null;
                    this.log('所有参数读取完成', 'success');
                } else {
                    this.readNextAllParam();
                }
            }
        } else if (this.deviceInfoReadQueue && this.deviceInfoReadQueue.length > 0 && this.deviceInfoCallback) {
            const expectedId = this.deviceInfoReadQueue[0];
            if (paramId === expectedId) {
                this.deviceInfoReadQueue.shift();
                this.deviceInfoCallback(paramId, paramVal);
                
                if (this.deviceInfoReadQueue.length === 0) {
                    this.deviceInfoCallback = null;
                    this.log('设备信息读取完成', 'success');
                } else {
                    this.readNextDeviceInfoParam();
                }
            }
        } else if (this.pidReadQueue && this.pidReadQueue.length > 0 && this.pidReadCallback) {
            const expectedId = this.pidReadQueue[0];
            if (paramId === expectedId) {
                this.pidReadQueue.shift();
                this.pidReadCallback(paramId, paramVal);
                
                if (this.pidReadQueue.length === 0) {
                    this.pidReadCallback = null;
                    this.log('PID参数读取完成', 'success');
                } else {
                    this.readNextPIDParam();
                }
            }
        }
    }

    onCheckFrame(data) {
        const { idGet, scGet, acGet } = data;
        this.addParsedData(`校验帧: ID=0x${idGet.toString(16).toUpperCase()}, SC=${scGet}, AC=${acGet}`, 'info');
    }

    initPIDTable() {
        const tbody = document.getElementById('pidTableBody');
        if (!tbody) return;
        
        const paramGroups = [
            {
                id: 'device_info',
                name: '设备信息',
                range: '0-10',
                expanded: true,
                params: [
                    { id: 0, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 1, name: 'HWTYPE', range: '0-65535', desc: '硬件种类' },
                    { id: 2, name: 'HWVER', range: '0-65535', desc: '硬件版本' },
                    { id: 3, name: 'SWVER', range: '0-65535', desc: '软件版本' },
                    { id: 4, name: 'BLVER', range: '0-65535', desc: 'BootLoader版本' },
                    { id: 5, name: 'INFO5', range: '0-65535', desc: '预留' },
                    { id: 6, name: 'INFO6', range: '0-65535', desc: '预留' },
                    { id: 7, name: 'INFO7', range: '0-65535', desc: '预留' },
                    { id: 8, name: 'INFO8', range: '0-65535', desc: '预留' },
                    { id: 9, name: 'INFO9', range: '0-65535', desc: '预留' },
                    { id: 10, name: 'INFO10', range: '0-65535', desc: '预留' }
                ]
            },
            {
                id: 'pid_params',
                name: 'PID参数',
                range: '11-64',
                expanded: false,
                params: [
                    { id: 11, name: 'PID_1_P', range: '0-65535', desc: '第1组PID：P：角速度环：ROL' },
                    { id: 12, name: 'PID_1_I', range: '0-65535', desc: '第1组PID：I：角速度环：ROL' },
                    { id: 13, name: 'PID_1_D', range: '0-65535', desc: '第1组PID：D：角速度环：ROL' },
                    { id: 14, name: 'PID_2_P', range: '0-65535', desc: '第2组PID：P：角速度环：PIT' },
                    { id: 15, name: 'PID_2_I', range: '0-65535', desc: '第2组PID：I：角速度环：PIT' },
                    { id: 16, name: 'PID_2_D', range: '0-65535', desc: '第2组PID：D：角速度环：PIT' },
                    { id: 17, name: 'PID_3_P', range: '0-65535', desc: '第3组PID：P：角速度环：YAW' },
                    { id: 18, name: 'PID_3_I', range: '0-65535', desc: '第3组PID：I：角速度环：YAW' },
                    { id: 19, name: 'PID_3_D', range: '0-65535', desc: '第3组PID：D：角速度环：YAW' },
                    { id: 20, name: 'PID_4_P', range: '0-65535', desc: '第4组PID：P：角度环：ROL' },
                    { id: 21, name: 'PID_4_I', range: '0-65535', desc: '第4组PID：I：角度环：ROL' },
                    { id: 22, name: 'PID_4_D', range: '0-65535', desc: '第4组PID：D：角度环：ROL' },
                    { id: 23, name: 'PID_5_P', range: '0-65535', desc: '第5组PID：P：角度环：PIT' },
                    { id: 24, name: 'PID_5_I', range: '0-65535', desc: '第5组PID：I：角度环：PIT' },
                    { id: 25, name: 'PID_5_D', range: '0-65535', desc: '第5组PID：D：角度环：PIT' },
                    { id: 26, name: 'PID_6_P', range: '0-65535', desc: '第6组PID：P：角度环：YAW' },
                    { id: 27, name: 'PID_6_I', range: '0-65535', desc: '第6组PID：I：角度环：YAW' },
                    { id: 28, name: 'PID_6_D', range: '0-65535', desc: '第6组PID：D：角度环：YAW' },
                    { id: 29, name: 'PID_7_P', range: '0-65535', desc: '第7组PID：P：垂直速度环' },
                    { id: 30, name: 'PID_7_I', range: '0-65535', desc: '第7组PID：I：垂直速度环' },
                    { id: 31, name: 'PID_7_D', range: '0-65535', desc: '第7组PID：D：垂直速度环' },
                    { id: 32, name: 'PID_8_P', range: '0-65535', desc: '第8组PID：P：垂直高度环' },
                    { id: 33, name: 'PID_8_I', range: '0-65535', desc: '第8组PID：I：垂直高度环' },
                    { id: 34, name: 'PID_8_D', range: '0-65535', desc: '第8组PID：D：垂直高度环' },
                    { id: 35, name: 'PID_9_P', range: '0-65535', desc: '第9组PID：P：水平速度环' },
                    { id: 36, name: 'PID_9_I', range: '0-65535', desc: '第9组PID：I：水平速度环' },
                    { id: 37, name: 'PID_9_D', range: '0-65535', desc: '第9组PID：D：水平速度环' },
                    { id: 38, name: 'PID_10_P', range: '0-65535', desc: '第10组PID：P：水平位置环' },
                    { id: 39, name: 'PID_10_I', range: '0-65535', desc: '第10组PID：I：水平位置环' },
                    { id: 40, name: 'PID_10_D', range: '0-65535', desc: '第10组PID：D：水平位置环' },
                    { id: 41, name: 'PID_11_P', range: '0-65535', desc: '第11组PID：P' },
                    { id: 42, name: 'PID_11_I', range: '0-65535', desc: '第11组PID：I' },
                    { id: 43, name: 'PID_11_D', range: '0-65535', desc: '第11组PID：D' },
                    { id: 44, name: 'PID_12_P', range: '0-65535', desc: '第12组PID：P' },
                    { id: 45, name: 'PID_12_I', range: '0-65535', desc: '第12组PID：I' },
                    { id: 46, name: 'PID_12_D', range: '0-65535', desc: '第12组PID：D' },
                    { id: 47, name: 'PID_13_P', range: '0-65535', desc: '第13组PID：P' },
                    { id: 48, name: 'PID_13_I', range: '0-65535', desc: '第13组PID：I' },
                    { id: 49, name: 'PID_13_D', range: '0-65535', desc: '第13组PID：D' },
                    { id: 50, name: 'PID_14_P', range: '0-65535', desc: '第14组PID：P' },
                    { id: 51, name: 'PID_14_I', range: '0-65535', desc: '第14组PID：I' },
                    { id: 52, name: 'PID_14_D', range: '0-65535', desc: '第14组PID：D' },
                    { id: 53, name: 'PID_15_P', range: '0-65535', desc: '第15组PID：P' },
                    { id: 54, name: 'PID_15_I', range: '0-65535', desc: '第15组PID：I' },
                    { id: 55, name: 'PID_15_D', range: '0-65535', desc: '第15组PID：D' },
                    { id: 56, name: 'PID_16_P', range: '0-65535', desc: '第16组PID：P' },
                    { id: 57, name: 'PID_16_I', range: '0-65535', desc: '第16组PID：I' },
                    { id: 58, name: 'PID_16_D', range: '0-65535', desc: '第16组PID：D' },
                    { id: 59, name: 'PID_17_P', range: '0-65535', desc: '第17组PID：P' },
                    { id: 60, name: 'PID_17_I', range: '0-65535', desc: '第17组PID：I' },
                    { id: 61, name: 'PID_17_D', range: '0-65535', desc: '第17组PID：D' },
                    { id: 62, name: 'PID_18_P', range: '0-65535', desc: '第18组PID：P' },
                    { id: 63, name: 'PID_18_I', range: '0-65535', desc: '第18组PID：I' },
                    { id: 64, name: 'PID_18_D', range: '0-65535', desc: '第18组PID：D' }
                ]
            },
            {
                id: 'other_params',
                name: '其他参数',
                range: '65-100',
                expanded: false,
                params: [
                    { id: 65, name: 'PID_ONE_POWER', range: '0-65535', desc: '单参数控制模式：动力参数' },
                    { id: 66, name: 'PID_ONE_LAG', range: '0-65535', desc: '单参数控制模式：动力响应参数' },
                    { id: 67, name: 'PID_ONE_FB', range: '0-65535', desc: '单参数控制模式：反馈增益参数' },
                    { id: 68, name: 'PID_MODE', range: '0-1', desc: '控制模式选择，0：普通PID；1：单参数型控制器' },
                    { id: 69, name: 'PAR69', range: '0-65535', desc: '预留' },
                    { id: 70, name: 'PAR70', range: '0-65535', desc: '预留' },
                    { id: 71, name: 'RCINMODE', range: '0-2', desc: '接收机输出方式选择，0：PWM；1：PPM；2：SBUS' },
                    { id: 72, name: 'UNLOCKPWM', range: '0-30', desc: '解锁后最低油门百分比，单位%' },
                    { id: 73, name: 'UNLOCKOO', range: '0-1', desc: '电机顺序启动开关，0：禁用；1：启用' },
                    { id: 74, name: 'AUTOGYRCAL', range: '0-1', desc: '开机自动校准陀螺仪，0：禁用；1：启用' },
                    { id: 75, name: 'BETTERYCELLS', range: '1-6', desc: '电池芯数，1-6' },
                    { id: 76, name: 'LVWARN', range: '0-400', desc: '低电压报警值，单位0.01V' },
                    { id: 77, name: 'LVRETN', range: '0-400', desc: '自动返航电压值，单位0.01V' },
                    { id: 78, name: 'LVDOWN', range: '0-400', desc: '自动降落电压值，单位0.01V' },
                    { id: 79, name: 'CENPOSX', range: '-100-100', desc: '重心X位置，单位厘米' },
                    { id: 80, name: 'CENPOSY', range: '-100-100', desc: '重心Y位置，单位厘米' },
                    { id: 81, name: 'CENPOSZ', range: '-100-100', desc: '重心Z位置，单位厘米' },
                    { id: 82, name: 'TAKEOFFHIGH', range: '0-500', desc: '起飞定高高度，单位厘米' },
                    { id: 83, name: 'TAKEOFFSPEED', range: '20-500', desc: '起飞上升速度，单位cm/s' },
                    { id: 84, name: 'LANDSPEED', range: '20-80', desc: '降落下降速度，单位cm/s' },
                    { id: 85, name: 'LANDSPEEDMAX', range: '80-300', desc: '降落快速下降速度，单位cm/s' },
                    { id: 86, name: 'AUTOLAND', range: '0-1', desc: '辅助降落开关，0：禁用；1：启用' },
                    { id: 87, name: 'HEATSWITCH', range: '0-1', desc: '飞控传感器恒温开关' },
                    { id: 88, name: 'HEATTMP', range: '45-65', desc: '飞控传感器恒温温度值，单位度' },
                    { id: 89, name: 'MAXSPEED_H', range: '0-1000', desc: '最大水平速度，单位cm/s' },
                    { id: 90, name: 'MAXSPEED_C', range: '0-1000', desc: '最大水平巡航速度，单位cm/s' },
                    { id: 91, name: 'MAXSPEED_U', range: '0-1000', desc: '最大上升速度，单位cm/s' },
                    { id: 92, name: 'MAXSPEED_D', range: '0-1000', desc: '最大下降速度，单位cm/s' },
                    { id: 93, name: 'NUL', range: '0-0', desc: '预留' },
                    { id: 94, name: 'SAFEATT', range: '0-1', desc: '姿态角保护功能，0：关闭；1：开启' },
                    { id: 95, name: 'MAGMODE', range: '0-1', desc: '罗盘运行模式' },
                    { id: 96, name: 'ACANGVELMAX', range: '150-400', desc: '最大姿态调整角速度，单位度/秒' },
                    { id: 97, name: 'YCANGVELMAX', range: '90-270', desc: '最大航向调整角速度，单位度/秒' },
                    { id: 98, name: 'YCANGACCMAX', range: '500-5000', desc: '最大航向调整角加速度，单位度/平方秒' },
                    { id: 99, name: 'RT_ALT', range: '1500-12000', desc: '返航高度，单位cm' },
                    { id: 100, name: 'RT_SPD', range: '400-800', desc: '返航速度，单位cm/s' }
                ]
            },
            {
                id: 'reserved_params',
                name: '预留参数',
                range: '101-150',
                expanded: false,
                params: [
                    { id: 101, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 102, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 103, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 104, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 105, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 106, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 107, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 108, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 109, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 110, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 111, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 112, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 113, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 114, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 115, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 116, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 117, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 118, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 119, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 120, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 121, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 122, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 123, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 124, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 125, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 126, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 127, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 128, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 129, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 130, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 131, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 132, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 133, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 134, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 135, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 136, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 137, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 138, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 139, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 140, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 141, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 142, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 143, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 144, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 145, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 146, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 147, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 148, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 149, name: 'NUL', range: '0-65535', desc: '预留' },
                    { id: 150, name: 'NUL', range: '0-65535', desc: '预留' }
                ]
            },
            {
                id: 'filter_params',
                name: '滤波/融合参数',
                range: '151-166',
                expanded: false,
                params: [
                    { id: 151, name: 'FILTER_GYR', range: '0-100', desc: '陀螺仪滤波参数，0不滤波' },
                    { id: 152, name: 'FILTER_ACC', range: '0-100', desc: '加速度滤波参数，0不滤波' },
                    { id: 153, name: 'FUSION_ATT', range: '0-100', desc: '姿态融合参数' },
                    { id: 154, name: 'FUSION_MAG', range: '0-100', desc: '罗盘融合参数' },
                    { id: 155, name: 'FUSION_HOR', range: '0-100', desc: '惯导水平面融合参数' },
                    { id: 156, name: 'FUSION_VER', range: '0-100', desc: '惯导垂直融合参数' },
                    { id: 157, name: 'FENCE_MODE', range: '0-1', desc: '电子围栏模式，0：圆柱形；1：立方体' },
                    { id: 158, name: 'FENCE_RADIUS', range: '0-65535', desc: '电子围栏半径，单位米' },
                    { id: 159, name: 'FENCE_WIDTH_X', range: '0-65535', desc: '电子围栏X方向宽度，单位米' },
                    { id: 160, name: 'FENCE_WIDTH_Y', range: '0-65535', desc: '电子围栏Y方向宽度，单位米' },
                    { id: 161, name: 'FENCE_HEIGHT', range: '0-65535', desc: '电子围栏高度，单位米' },
                    { id: 162, name: 'COM1_BAUD', range: '0-2000000', desc: '凌霄IMU串口1波特率' },
                    { id: 163, name: 'COM2_BAUD', range: '0-2000000', desc: '凌霄IMU串口2波特率' },
                    { id: 164, name: 'COM2_MODE', range: '0-1', desc: '凌霄IMU串口2工作模式' },
                    { id: 165, name: 'RGBOUT_ENA', range: '0-1', desc: '飞控RGB灯光信号输出开关' },
                    { id: 166, name: 'AVOID_HDIST', range: '50-2000', desc: '水平避障距离，单位厘米' }
                ]
            }
        ];
        
        let html = '';
        for (const group of paramGroups) {
            const expandedClass = group.expanded ? 'expanded' : 'collapsed';
            const rowsStyle = group.expanded ? '' : 'display: none;';
            
            html += `<tr class="param-group-header ${expandedClass}" data-group="${group.id}">
                <td colspan="6" class="group-header-cell">
                    <span class="group-toggle-icon">${group.expanded ? '▼' : '▶'}</span>
                    <span class="group-name">${group.name}</span>
                    <span class="group-range">(序号 ${group.range})</span>
                    <span class="group-count">${group.params.length} 项</span>
                </td>
            </tr>`;
            
            for (const param of group.params) {
                html += `<tr class="param-row group-${group.id}" style="${rowsStyle}">
                    <td><input type="checkbox" class="param-checkbox"></td>
                    <td class="param-index">${param.id}</td>
                    <td class="param-name">${param.name}</td>
                    <td><input type="number" step="1" id="param_${param.id}" value="0"></td>
                    <td class="param-range">${param.range}</td>
                    <td class="param-desc">${param.desc}</td>
                </tr>`;
            }
        }
        
        tbody.innerHTML = html;
        
        tbody.querySelectorAll('.param-group-header').forEach(header => {
            header.addEventListener('click', () => {
                const groupId = header.dataset.group;
                const isExpanded = header.classList.contains('expanded');
                const rows = tbody.querySelectorAll(`.group-${groupId}`);
                const icon = header.querySelector('.group-toggle-icon');
                
                if (isExpanded) {
                    header.classList.remove('expanded');
                    header.classList.add('collapsed');
                    icon.textContent = '▶';
                    rows.forEach(row => row.style.display = 'none');
                } else {
                    header.classList.remove('collapsed');
                    header.classList.add('expanded');
                    icon.textContent = '▼';
                    rows.forEach(row => row.style.display = '');
                }
            });
        });
        
        // 全选复选框功能
        const selectAllCheckbox = document.getElementById('selectAllParams');
        if (selectAllCheckbox) {
            selectAllCheckbox.addEventListener('change', (e) => {
                const checkboxes = document.querySelectorAll('.param-checkbox');
                checkboxes.forEach(checkbox => {
                    checkbox.checked = e.target.checked;
                });
            });
        }
    }

    readAllParams() {
        if (!this.isConnected) {
            this.log('请先连接串口', 'warning');
            return;
        }
        
        this.allParamsReadQueue = [];
        for (let i = 0; i <= 166; i++) {
            this.allParamsReadQueue.push(i);
        }
        
        this.allParamsCallback = (paramId, paramVal) => {
            const input = document.getElementById(`param_${paramId}`);
            if (input) {
                input.value = paramVal;
            }
        };
        
        this.log('开始读取所有参数(0-166)...', 'info');
        this.readNextAllParam();
    }

    readNextAllParam() {
        if (this.allParamsReadQueue.length === 0) {
            this.log('所有参数读取完成', 'success');
            this.allParamsCallback = null;
            return;
        }
        
        const paramId = this.allParamsReadQueue[0];
        const frame = this.parser.buildParamReadFrame(paramId);
        this.sendData(frame);
        this.addTxData(Array.from(frame));
        this.addParsedData(`发送读取参数: 序号=${paramId}`, 'info');
        
        if (this.allParamsTimeout) {
            clearTimeout(this.allParamsTimeout);
        }
        this.allParamsTimeout = setTimeout(() => {
            if (this.allParamsReadQueue.length > 0 && this.allParamsReadQueue[0] === paramId) {
                this.addParsedData(`参数读取超时: 序号=${paramId}, 重试...`, 'warning');
                this.readNextAllParam();
            }
        }, 500);
    }

    async writeAllParams() {
        if (!this.isConnected) {
            this.log('请先连接串口', 'warning');
            return;
        }
        
        this.log('开始写入PID参数(11-64)...', 'info');
        
        for (let i = 11; i <= 64; i++) {
            const input = document.getElementById(`param_${i}`);
            if (input) {
                const value = parseInt(input.value) || 0;
                
                const frame = this.parser.buildParamWriteFrame(i, value);
                await this.sendData(frame);
                this.addTxData(Array.from(frame));
                this.addParsedData(`写入参数: 序号=${i}, 值=${value}`, 'info');
                
                await new Promise(resolve => setTimeout(resolve, 50));
            }
        }
        
        this.log('PID参数写入完成', 'success');
    }

    readPID() {
        if (!this.isConnected) {
            this.log('请先连接串口', 'warning');
            return;
        }
        
        this.pidReadQueue = [];
        // PID_1到PID_18 (序号11-64)
        for (let i = 11; i <= 64; i++) {
            this.pidReadQueue.push(i);
        }
        
        this.pidReadCallback = (paramId, paramVal) => {
            const input = document.getElementById(`param_${paramId}`);
            if (input) {
                input.value = paramVal;
            }
        };
        
        this.log('开始读取PID参数(11-64)...', 'info');
        this.readNextPIDParam();
    }

    readNextPIDParam() {
        if (this.pidReadQueue.length === 0) return;
        
        const paramId = this.pidReadQueue[0];
        const frame = this.parser.buildParamReadFrame(paramId);
        this.sendData(frame);
        this.addTxData(Array.from(frame));
        this.addParsedData(`发送读取参数: 序号=${paramId}`, 'info');
        
        if (this.pidReadTimeout) {
            clearTimeout(this.pidReadTimeout);
        }
        this.pidReadTimeout = setTimeout(() => {
            if (this.pidReadQueue.length > 0 && this.pidReadQueue[0] === paramId) {
                this.addParsedData(`参数读取超时: 序号=${paramId}, 重试...`, 'warning');
                this.readNextPIDParam();
            }
        }, 500);
    }

    updatePIDInput(paramId, value) {
        const input = document.getElementById(`param_${paramId}`);
        if (input) {
            input.value = value;
        }
    }

    async writePID() {
        if (!this.isConnected) {
            this.log('请先连接串口', 'warning');
            return;
        }
        
        this.log('开始写入PID参数(11-64)...', 'info');
        
        for (let i = 11; i <= 64; i++) {
            const input = document.getElementById(`param_${i}`);
            if (input) {
                const value = parseInt(input.value) || 0;
                
                const frame = this.parser.buildParamWriteFrame(i, value);
                await this.sendData(frame);
                this.addTxData(Array.from(frame));
                this.addParsedData(`写入参数: 序号=${i}, 值=${value}`, 'info');
                
                await new Promise(resolve => setTimeout(resolve, 50));
            }
        }
        
        this.log('PID参数写入完成', 'success');
    }

    resetPID() {
        const frame = this.parser.buildCMDFrame(0x00, 0xAA);
        this.sendData(frame);
        this.addTxData(Array.from(frame));
        this.log('发送重置PID指令', 'info');
    }

    clearPID() {
        for (let i = 11; i <= 64; i++) {
            const input = document.getElementById(`param_${i}`);
            if (input) {
                input.value = '0';
            }
        }
        this.log('PID参数已清零(界面)', 'info');
    }

    savePID() {
        this.log('注意: 写入的数据没有存入Flash,单片机重启后会恢复原值', 'warning');
    }

    readDeviceInfo() {
        if (!this.isConnected) {
            this.log('请先连接串口', 'warning');
            return;
        }
        
        this.deviceInfoReadQueue = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
        this.deviceInfoCallback = (paramId, paramVal) => {
            this.updateDeviceInfoDisplay(paramId, paramVal);
        };
        
        this.log('开始读取设备信息...', 'info');
        this.readNextDeviceInfoParam();
    }

    readNextDeviceInfoParam() {
        if (this.deviceInfoReadQueue.length === 0) {
            this.log('设备信息读取完成', 'success');
            this.deviceInfoCallback = null;
            return;
        }
        
        const paramId = this.deviceInfoReadQueue[0];
        const frame = this.parser.buildParamReadFrame(paramId);
        this.sendData(frame);
        this.addTxData(Array.from(frame));
        this.addParsedData(`发送读取设备信息: 序号=${paramId}`, 'info');
    }

    updateDeviceInfoDisplay(paramId, paramVal) {
        const infoMap = {
            0: { id: 'hardwareType', label: '硬件类型', transform: (v) => v.toString() },
            1: { id: 'hardwareVer', label: '硬件版本', transform: (v) => v.toString() },
            2: { id: 'softwareVer', label: '软件版本', transform: (v) => v.toString() },
            3: { id: 'protocolVer', label: '协议版本', transform: (v) => v.toString() },
            4: { id: null, label: '参数4', transform: (v) => v.toString() },
            5: { id: null, label: '参数5', transform: (v) => v.toString() },
            6: { id: null, label: '参数6', transform: (v) => v.toString() },
            7: { id: null, label: '参数7', transform: (v) => v.toString() },
            8: { id: null, label: '参数8', transform: (v) => v.toString() },
            9: { id: null, label: '参数9', transform: (v) => v.toString() },
            10: { id: null, label: '参数10', transform: (v) => v.toString() }
        };
        
        const info = infoMap[paramId];
        if (info && info.id) {
            const element = document.getElementById(info.id);
            if (element) {
                element.textContent = info.transform(paramVal);
            }
        }
    }

    sendCalibrationCommand(cmd) {
        let frame;
        switch (cmd) {
            case 0x01:
                frame = this.parser.accCalibrate();
                break;
            case 0x02:
                frame = this.parser.gyroCalibrate();
                break;
            case 0x03:
                frame = this.parser.levelCalibrate();
                break;
            case 0x04:
                frame = this.parser.magCalibrate();
                break;
            case 0x05:
                frame = this.parser.accSixSideCalibrate();
                break;
            case 0x00:
            default:
                frame = this.parser.buildCMDFrame(0x00, 0x00);
                break;
        }
        this.sendData(frame);

        const cmdNames = ['退出校准', '加速度计校准', '陀螺仪校准', '水平校准', '磁力计校准', '6面校准'];
        this.log('发送: ' + (cmdNames[cmd] || '未知校准指令'), 'info');
    }

    arm() {
        const frame = this.parser.arm();
        this.sendData(frame);
        this.log('发送解锁指令', 'info');
    }

    disarm() {
        const frame = this.parser.disarm();
        this.sendData(frame);
        this.log('发送锁定指令', 'info');
    }

    readFlyMode() {
        const frame = this.parser.buildParamReadFrame(0x01);
        this.sendData(frame);
        this.lastDataTime = Date.now();
        this.log('发送读取飞行模式指令', 'info');
    }

    writeFlyMode() {
        const mode = parseInt(document.getElementById('mode0').value);
        const frame = this.parser.setFlyMode(mode);
        this.sendData(frame);
        this.lastDataTime = Date.now();
        this.log('发送飞行模式配置', 'info');
    }

    readParam() {
        const paramIndex = parseInt(document.getElementById('paramIndex').value);
        const frame = this.parser.buildParamReadFrame(paramIndex);
        this.sendData(frame);
        this.lastDataTime = Date.now();
        this.log(`发送读取参数指令,序号: ${paramIndex}`, 'info');
    }

    writeParam() {
        const paramIndex = parseInt(document.getElementById('paramIndex').value);
        const paramValue = parseFloat(document.getElementById('paramValue').value);
        const paramValInt = Math.round(paramValue * 100);

        const frame = this.parser.buildParamWriteFrame(paramIndex, paramValInt);
        this.sendData(frame);
        this.lastDataTime = Date.now();
        this.log(`发送参数设置: 序号=${paramIndex}, 值=${paramValue}`, 'info');
    }

    saveParamsToFile() {
        const params = [];
        for (let i = 0; i <= 166; i++) {
            const input = document.getElementById(`param_${i}`);
            if (input) {
                const value = parseInt(input.value) || 0;
                params.push({ id: i, value: value });
            }
        }
        
        const data = {
            version: '1.0',
            timestamp: new Date().toISOString(),
            description: '飞控参数配置文件',
            params: params
        };
        
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `飞控参数_${new Date().toLocaleDateString().replace(/\//g, '-')}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.log('参数已保存到文件', 'success');
    }

    loadParamsFromFile() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    
                    if (!data.params || !Array.isArray(data.params)) {
                        this.log('无效的参数文件格式', 'error');
                        return;
                    }
                    
                    let loadedCount = 0;
                    for (const param of data.params) {
                        const inputEl = document.getElementById(`param_${param.id}`);
                        if (inputEl && param.value !== undefined) {
                            inputEl.value = param.value;
                            loadedCount++;
                        }
                    }
                    
                    this.log(`已从文件加载 ${loadedCount} 个参数`, 'success');
                } catch (error) {
                    this.log('解析文件失败: ' + error.message, 'error');
                }
            };
            reader.readAsText(file);
        };
        
        input.click();
    }

    saveSelectedParamsToFile() {
        const params = [];
        const checkboxes = document.querySelectorAll('.param-row input[type="checkbox"]');
        
        checkboxes.forEach(checkbox => {
            if (checkbox.checked) {
                const row = checkbox.closest('.param-row');
                const paramId = parseInt(row.querySelector('.param-index').textContent);
                const input = document.getElementById(`param_${paramId}`);
                if (input) {
                    const value = parseInt(input.value) || 0;
                    params.push({ id: paramId, value: value });
                }
            }
        });
        
        if (params.length === 0) {
            this.log('请先勾选要保存的参数', 'warning');
            return;
        }
        
        const data = {
            version: '1.0',
            timestamp: new Date().toISOString(),
            description: '飞控参数配置文件（勾选保存）',
            params: params
        };
        
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `飞控参数_勾选_${new Date().toLocaleDateString().replace(/\//g, '-')}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.log(`已保存 ${params.length} 个勾选的参数到文件`, 'success');
    }

    clearAllParams() {
        this.log('开始清零所有参数...', 'info');
        
        for (let i = 11; i <= 64; i++) {
            const input = document.getElementById(`param_${i}`);
            if (input) {
                input.value = '0';
            }
        }

        this.log('参数清零完成', 'success');
    }

    log(message, type = 'info') {
        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.setAttribute('data-time', new Date().toLocaleTimeString());
        
        const colors = {
            info: '#10b981',
            success: '#10b981',
            warning: '#f59e0b',
            error: '#ef4444'
        };
        entry.style.color = colors[type] || colors.info;
        entry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;

        this.logContainer.appendChild(entry);
        this.logContainer.scrollTop = this.logContainer.scrollHeight;

        while (this.logContainer.children.length > 100) {
            this.logContainer.removeChild(this.logContainer.firstChild);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.groundStation = new GroundStation();
});
