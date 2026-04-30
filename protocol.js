// 匿名科创V7通信协议解析模块
// 协议版本: V7.15

class ProtocolParser {
    constructor() {
        this.rxBuffer = new Uint8Array(100);
        this.rxState = 0;
        this.dataLength = 0;
        this.dataCount = 0;

        this.flightData = {
            // 惯性传感器数据 (ID: 0x01)
            accX: 0, accY: 0, accZ: 0,
            gyrX: 0, gyrY: 0, gyrZ: 0,
            shockSta: 0,

            // 罗盘、气压、温度数据 (ID: 0x02)
            magX: 0, magY: 0, magZ: 0,
            altBar: 0,
            temp: 0,
            barSta: 0,
            magSta: 0,

            // 姿态数据 - 欧拉角 (ID: 0x03)
            roll: 0, pitch: 0, yaw: 0,
            fusionSta: 0,

            // 高度数据 (ID: 0x05)
            altFu: 0,
            altAdd: 0,
            altSta: 0,

            // 飞控运行模式 (ID: 0x06)
            mode: 0,
            locked: 0,
            cid: 0,
            cmd0: 0,
            cmd1: 0,

            // 飞行速度数据 (ID: 0x07)
            speedX: 0, speedY: 0, speedZ: 0,

            // 位置偏移数据 (ID: 0x08)
            posX: 0, posY: 0,

            // 风速估计 (ID: 0x09)
            windX: 0, windY: 0,

            // 目标姿态数据 (ID: 0x0A)
            tarRol: 0, tarPit: 0, tarYaw: 0,

            // 目标速度数据 (ID: 0x0B)
            tarSpeedX: 0, tarSpeedY: 0, tarSpeedZ: 0,

            // 回航信息 (ID: 0x0C)
            rAngle: 0, rDistance: 0,

            // 电压电流数据 (ID: 0x0D)
            voltage: 0, current: 0,

            // 外接模块工作状态 (ID: 0x0E)
            staGVel: 0, staGPos: 0, staGps: 0, staAltAdd: 0,

            // RGB亮度信息 (ID: 0x0F)
            briR: 0, briG: 0, briB: 0, briA: 0,

            // PWM控制量 (ID: 0x20)
            pwm: [0, 0, 0, 0, 0, 0, 0, 0],

            // 姿态控制量 (ID: 0x21)
            ctrlRol: 0, ctrlPit: 0, ctrlThr: 0, ctrlYaw: 0,

            // GPS传感器信息 (ID: 0x30)
            gpsFixSta: 0,
            gpsSNum: 0,
            gpsLng: 0,
            gpsLat: 0,
            gpsAlt: 0,
            gpsNSpe: 0,
            gpsESpe: 0,
            gpsDSpe: 0,
            gpsPdop: 0,
            gpsSacc: 0,
            gpsVacc: 0,

            // 遥控器数据 (ID: 0x40)
            rcRol: 0, rcPit: 0, rcThr: 0, rcYaw: 0,
            rcAux1: 0, rcAux2: 0, rcAux3: 0, rcAux4: 0, rcAux5: 0, rcAux6: 0,

            // 通信状态
            lastUpdateTime: 0,
            frameCount: 0,
            isConnected: false
        };

        this.pidParams = {
            group1: { rollP: 0, rollI: 0, rollD: 0, pitchP: 0, pitchI: 0, pitchD: 0, yawP: 0, yawI: 0, yawD: 0 },
            group2: { pid4P: 0, pid4I: 0, pid4D: 0, pid5P: 0, pid5I: 0, pid5D: 0, pid6P: 0, pid6I: 0, pid6D: 0 },
            group3: { rollP: 0, rollI: 0, rollD: 0, pitchP: 0, pitchI: 0, pitchD: 0, yawP: 0, yawI: 0, yawD: 0 }
        };

        this.HEADER = 0xAA;
        this.ADDR_PC = 0xAF;
        this.ADDR_FC = 0x05;
        this.ADDR_BROADCAST = 0xFF;
    }

    parseByte(byte) {
        switch (this.rxState) {
            case 0:
                if (byte === this.HEADER) {
                    this.rxBuffer[0] = byte;
                    this.rxState = 1;
                }
                break;

            case 1:
                this.rxBuffer[1] = byte;
                this.rxState = 2;
                break;

            case 2:
                if (byte < 0xF1) {
                    this.rxBuffer[2] = byte;
                    this.rxState = 3;
                } else {
                    this.rxState = 0;
                }
                break;

            case 3:
                if (byte < 100) {
                    this.rxBuffer[3] = byte;
                    this.dataLength = byte;
                    this.dataCount = 0;
                    if (this.dataLength === 0) {
                        this.rxState = 5;
                    } else {
                        this.rxState = 4;
                    }
                } else {
                    this.rxState = 0;
                }
                break;

            case 4:
                this.dataCount++;
                this.rxBuffer[4 + this.dataCount - 1] = byte;
                if (this.dataCount >= this.dataLength) {
                    this.rxState = 5;
                }
                break;

            case 5:
                this.rxBuffer[4 + this.dataLength] = byte;
                this.rxState = 6;
                break;

            case 6:
                this.rxBuffer[5 + this.dataLength] = byte;
                this.validateAndParse();
                this.rxState = 0;
                break;
        }
    }

    validateAndParse() {
        const frameLength = 6 + this.dataLength;

        let sumCheck = 0;
        let addCheck = 0;

        for (let i = 0; i < frameLength - 2; i++) {
            sumCheck += this.rxBuffer[i];
            addCheck += sumCheck;
        }

        sumCheck &= 0xFF;
        addCheck &= 0xFF;

        if (sumCheck !== this.rxBuffer[frameLength - 2] || addCheck !== this.rxBuffer[frameLength - 1]) {
            console.warn('数据帧校验失败');
            if (window.groundStation) {
                window.groundStation.errorCount++;
                window.groundStation.addParsedData('校验失败', 'error');
            }
            return;
        }

        if (this.rxBuffer[0] !== this.HEADER) {
            return;
        }

        const dAddr = this.rxBuffer[1];
        const funcCode = this.rxBuffer[2];

        // 帧计数
        if (window.groundStation) {
            window.groundStation.frameCount++;
            window.groundStation.updateMonitorStats();
        }

        if (dAddr === this.ADDR_PC) {
            this.parseUplinkFrame(funcCode);
        }
    }

    parseUplinkFrame(funcCode) {
        const data = this.rxBuffer.subarray(4, 4 + this.dataLength);

        switch (funcCode) {
            case 0x00:
                this.parseCheckFrame(data);
                break;
            case 0x01:
                this.parseIMUFrame(data);
                break;
            case 0x02:
                this.parseMagBarTempFrame(data);
                break;
            case 0x03:
                this.parseEulerFrame(data);
                break;
            case 0x04:
                this.parseQuaternionFrame(data);
                break;
            case 0x05:
                this.parseAltitudeFrame(data);
                break;
            case 0x06:
                this.parseFlyModeFrame(data);
                break;
            case 0x07:
                this.parseSpeedFrame(data);
                break;
            case 0x08:
                this.parsePositionFrame(data);
                break;
            case 0x09:
                this.parseWindFrame(data);
                break;
            case 0x0A:
                this.parseTargetAttitudeFrame(data);
                break;
            case 0x0B:
                this.parseTargetSpeedFrame(data);
                break;
            case 0x0C:
                this.parseReturnHomeFrame(data);
                break;
            case 0x0D:
                this.parsePowerFrame(data);
                break;
            case 0x0E:
                this.parseModuleStatusFrame(data);
                break;
            case 0x0F:
                this.parseRGBFrame(data);
                break;
            case 0x20:
                this.parsePWMFrame(data);
                break;
            case 0x21:
                this.parseAttitudeCtrlFrame(data);
                break;
            case 0x30:
                this.parseGPSFrame(data);
                break;
            case 0x40:
                this.parseRCDataFrame(data);
                break;
            case 0xA0:
                this.parseLogStringFrame(data);
                break;
            case 0xA1:
                this.parseLogValueFrame(data);
                break;
            case 0xE2:
                this.parseParamResponseFrame(data);
                break;
            default:
                if (funcCode >= 0xF1 && funcCode <= 0xFA) {
                    this.parseFlexibleFrame(funcCode, data);
                } else {
                    console.log('未知功能字: 0x' + funcCode.toString(16).toUpperCase());
                }
        }

        this.updateConnectionStatus();
    }

    parseCheckFrame(data) {
        const idGet = data[0];
        const scGet = data[2];
        const acGet = data[3];
        console.log('收到校验帧, ID:', '0x' + idGet.toString(16).toUpperCase(), 'SC:', scGet, 'AC:', acGet);
        
        if (window.onCheckFrame) {
            window.onCheckFrame({ idGet, scGet, acGet });
        }
    }

    parseIMUFrame(data) {
        this.flightData.accX = this.readInt16(data[0], data[1]);
        this.flightData.accY = this.readInt16(data[2], data[3]);
        this.flightData.accZ = this.readInt16(data[4], data[5]);
        this.flightData.gyrX = this.readInt16(data[6], data[7]);
        this.flightData.gyrY = this.readInt16(data[8], data[9]);
        this.flightData.gyrZ = this.readInt16(data[10], data[11]);
        this.flightData.shockSta = data[12];

        if (window.updateIMUData) {
            window.updateIMUData(this.flightData);
        }
    }

    parseMagBarTempFrame(data) {
        this.flightData.magX = this.readInt16(data[0], data[1]);
        this.flightData.magY = this.readInt16(data[2], data[3]);
        this.flightData.magZ = this.readInt16(data[4], data[5]);
        this.flightData.altBar = this.readInt32(data[6], data[7], data[8], data[9]);
        this.flightData.temp = this.readInt16(data[10], data[11]) / 10.0;
        this.flightData.barSta = data[12];
        this.flightData.magSta = data[13];

        if (window.updateMagBarTempData) {
            window.updateMagBarTempData(this.flightData);
        }
    }

    parseEulerFrame(data) {
        this.flightData.roll = this.readInt16(data[0], data[1]) / 100.0;
        this.flightData.pitch = this.readInt16(data[2], data[3]) / 100.0;
        this.flightData.yaw = this.readInt16(data[4], data[5]) / 100.0;
        this.flightData.fusionSta = data[6];

        // 添加解析数据显示
        if (window.groundStation) {
            window.groundStation.addParsedData(
                `姿态数据: Roll=${this.flightData.roll.toFixed(2)}° Pitch=${this.flightData.pitch.toFixed(2)}° Yaw=${this.flightData.yaw.toFixed(2)}°`,
                'success'
            );
            // 更新波形
            window.groundStation.updateWaveform({
                roll: this.flightData.roll,
                pitch: this.flightData.pitch,
                yaw: this.flightData.yaw
            });
        }

        if (window.updateEulerData) {
            window.updateEulerData(this.flightData);
        }
    }

    parseQuaternionFrame(data) {
        console.log('四元数数据:', data);
    }

    parseAltitudeFrame(data) {
        this.flightData.altFu = this.readInt32(data[0], data[1], data[2], data[3]);
        this.flightData.altAdd = this.readInt32(data[4], data[5], data[6], data[7]);
        this.flightData.altSta = data[8];

        if (window.updateAltitudeData) {
            window.updateAltitudeData(this.flightData);
        }
    }

    parseFlyModeFrame(data) {
        this.flightData.mode = data[0];
        this.flightData.locked = data[1];
        this.flightData.cid = data[2];
        this.flightData.cmd0 = data[3];
        this.flightData.cmd1 = data[4];

        if (window.updateFlyModeData) {
            window.updateFlyModeData(this.flightData);
        }
    }

    parseSpeedFrame(data) {
        this.flightData.speedX = this.readInt16(data[0], data[1]);
        this.flightData.speedY = this.readInt16(data[2], data[3]);
        this.flightData.speedZ = this.readInt16(data[4], data[5]);

        if (window.updateSpeedData) {
            window.updateSpeedData(this.flightData);
        }
    }

    parsePositionFrame(data) {
        this.flightData.posX = this.readInt32(data[0], data[1], data[2], data[3]);
        this.flightData.posY = this.readInt32(data[4], data[5], data[6], data[7]);

        if (window.updatePositionData) {
            window.updatePositionData(this.flightData);
        }
    }

    parseWindFrame(data) {
        this.flightData.windX = this.readInt16(data[0], data[1]);
        this.flightData.windY = this.readInt16(data[2], data[3]);

        if (window.updateWindData) {
            window.updateWindData(this.flightData);
        }
    }

    parseTargetAttitudeFrame(data) {
        this.flightData.tarRol = this.readInt16(data[0], data[1]) / 100.0;
        this.flightData.tarPit = this.readInt16(data[2], data[3]) / 100.0;
        this.flightData.tarYaw = this.readInt16(data[4], data[5]) / 100.0;

        if (window.updateTargetAttitudeData) {
            window.updateTargetAttitudeData(this.flightData);
        }
    }

    parseTargetSpeedFrame(data) {
        this.flightData.tarSpeedX = this.readInt16(data[0], data[1]);
        this.flightData.tarSpeedY = this.readInt16(data[2], data[3]);
        this.flightData.tarSpeedZ = this.readInt16(data[4], data[5]);

        if (window.updateTargetSpeedData) {
            window.updateTargetSpeedData(this.flightData);
        }
    }

    parseReturnHomeFrame(data) {
        this.flightData.rAngle = this.readInt16(data[0], data[1]) / 10.0;
        this.flightData.rDistance = this.readUint16(data[2], data[3]);

        if (window.updateReturnHomeData) {
            window.updateReturnHomeData(this.flightData);
        }
    }

    parsePowerFrame(data) {
        this.flightData.voltage = this.readUint16(data[0], data[1]) / 100.0;
        this.flightData.current = this.readUint16(data[2], data[3]) / 100.0;

        if (window.updatePowerData) {
            window.updatePowerData(this.flightData);
        }
    }

    parseModuleStatusFrame(data) {
        this.flightData.staGVel = data[0];
        this.flightData.staGPos = data[1];
        this.flightData.staGps = data[2];
        this.flightData.staAltAdd = data[3];

        if (window.updateModuleStatusData) {
            window.updateModuleStatusData(this.flightData);
        }
    }

    parseRGBFrame(data) {
        this.flightData.briR = data[0];
        this.flightData.briG = data[1];
        this.flightData.briB = data[2];
        this.flightData.briA = data[3];

        if (window.updateRGBData) {
            window.updateRGBData(this.flightData);
        }
    }

    parsePWMFrame(data) {
        const pwmCount = Math.min(Math.floor(data.length / 2), 8);
        for (let i = 0; i < pwmCount; i++) {
            this.flightData.pwm[i] = this.readUint16(data[i * 2], data[i * 2 + 1]);
        }

        if (window.updatePWMData) {
            window.updatePWMData(this.flightData);
        }
    }

    parseAttitudeCtrlFrame(data) {
        this.flightData.ctrlRol = this.readInt16(data[0], data[1]);
        this.flightData.ctrlPit = this.readInt16(data[2], data[3]);
        this.flightData.ctrlThr = this.readInt16(data[4], data[5]);
        this.flightData.ctrlYaw = this.readInt16(data[6], data[7]);

        if (window.updateAttitudeCtrlData) {
            window.updateAttitudeCtrlData(this.flightData);
        }
    }

    parseGPSFrame(data) {
        this.flightData.gpsFixSta = data[0];
        this.flightData.gpsSNum = data[1];
        this.flightData.gpsLng = this.readInt32(data[2], data[3], data[4], data[5]) / 1e7;
        this.flightData.gpsLat = this.readInt32(data[6], data[7], data[8], data[9]) / 1e7;
        this.flightData.gpsAlt = this.readInt32(data[10], data[11], data[12], data[13]);
        this.flightData.gpsNSpe = this.readInt16(data[14], data[15]);
        this.flightData.gpsESpe = this.readInt16(data[16], data[17]);
        this.flightData.gpsDSpe = this.readInt16(data[18], data[19]);
        this.flightData.gpsPdop = data[20] * 0.01;
        this.flightData.gpsSacc = data[21] * 0.01;
        this.flightData.gpsVacc = data[22] * 0.01;

        if (window.updateGPSData) {
            window.updateGPSData(this.flightData);
        }
    }

    parseRCDataFrame(data) {
        this.flightData.rcRol = this.readInt16(data[0], data[1]);
        this.flightData.rcPit = this.readInt16(data[2], data[3]);
        this.flightData.rcThr = this.readInt16(data[4], data[5]);
        this.flightData.rcYaw = this.readInt16(data[6], data[7]);
        this.flightData.rcAux1 = this.readInt16(data[8], data[9]);
        this.flightData.rcAux2 = this.readInt16(data[10], data[11]);
        this.flightData.rcAux3 = this.readInt16(data[12], data[13]);
        this.flightData.rcAux4 = this.readInt16(data[14], data[15]);
        this.flightData.rcAux5 = this.readInt16(data[16], data[17]);
        this.flightData.rcAux6 = this.readInt16(data[18], data[19]);

        if (window.updateRCData) {
            window.updateRCData(this.flightData);
        }
    }

    parseLogStringFrame(data) {
        const color = data[0];
        const str = String.fromCharCode.apply(null, data.slice(1));
        
        if (window.updateLogString) {
            window.updateLogString({ color, str });
        }
    }

    parseLogValueFrame(data) {
        const val = this.readInt32(data[0], data[1], data[2], data[3]);
        const str = String.fromCharCode.apply(null, data.slice(4));
        
        if (window.updateLogValue) {
            window.updateLogValue({ val, str });
        }
    }

    parseParamResponseFrame(data) {
        if (data.length < 6) {
            console.warn('参数返回帧数据长度不足:', data.length);
            return;
        }
        const paramId = data[0] | (data[1] << 8);
        const paramVal = this.readInt32(data[2], data[3], data[4], data[5]);
        
        console.log('收到参数返回帧, ID:', '0x' + paramId.toString(16).toUpperCase(), '值:', paramVal);
        
        if (window.onParamResponse) {
            window.onParamResponse({ paramId, paramVal });
        }
    }

    parseFlexibleFrame(funcCode, data) {
        console.log('灵活格式帧 0x' + funcCode.toString(16).toUpperCase() + ':', data);
        
        if (window.updateFlexibleData) {
            window.updateFlexibleData({ funcCode, data });
        }
    }

    updateConnectionStatus() {
        this.flightData.lastUpdateTime = Date.now();
        this.flightData.frameCount++;
        this.flightData.isConnected = true;

        if (window.checkCommunicationStatus) {
            window.checkCommunicationStatus(this.flightData.lastUpdateTime);
        }
    }

    readInt16(low, high) {
        const value = (high << 8) | low;
        return value > 32767 ? value - 65536 : value;
    }

    readUint16(low, high) {
        return (high << 8) | low;
    }

    readInt32(b0, b1, b2, b3) {
        const value = (b3 << 24) | (b2 << 16) | (b1 << 8) | b0;
        return value > 2147483647 ? value - 4294967296 : value;
    }

    readUint32(b0, b1, b2, b3) {
        return (b3 << 24) | (b2 << 16) | (b1 << 8) | b0;
    }

    buildFrame(dAddr, funcCode, data) {
        const buffer = [];
        let index = 0;

        buffer[index++] = this.HEADER;
        buffer[index++] = dAddr;
        buffer[index++] = funcCode;

        const lengthIndex = index++;
        buffer[lengthIndex] = 0;

        if (data && data.length > 0) {
            for (let i = 0; i < data.length; i++) {
                buffer[index++] = data[i];
            }
        }

        buffer[lengthIndex] = index - 4;

        let sumCheck = 0;
        let addCheck = 0;
        for (let i = 0; i < index; i++) {
            sumCheck += buffer[i];
            addCheck += sumCheck;
        }
        buffer[index++] = sumCheck & 0xFF;
        buffer[index++] = addCheck & 0xFF;

        return new Uint8Array(buffer);
    }

    buildCMDFrame(cid, cmd0, cmd1, cmd2, cmd3, cmd4, cmd5, cmd6, cmd7, cmd8, cmd9) {
        const data = [cid, cmd0 || 0, cmd1 || 0, cmd2 || 0, cmd3 || 0, cmd4 || 0, cmd5 || 0, cmd6 || 0, cmd7 || 0, cmd8 || 0, cmd9 || 0];
        return this.buildFrame(this.ADDR_FC, 0xE0, data);
    }

    buildParamReadFrame(paramId) {
        const data = [paramId & 0xFF, (paramId >> 8) & 0xFF];
        return this.buildFrame(this.ADDR_FC, 0xE1, data);
    }

    buildParamWriteFrame(paramId, paramVal) {
        const data = [
            paramId & 0xFF, (paramId >> 8) & 0xFF,
            paramVal & 0xFF, (paramVal >> 8) & 0xFF, (paramVal >> 16) & 0xFF, (paramVal >> 24) & 0xFF
        ];
        return this.buildFrame(this.ADDR_FC, 0xE2, data);
    }

    buildWaypointReadFrame(num) {
        return this.buildFrame(this.ADDR_FC, 0x60, [num]);
    }

    buildWaypointWriteFrame(waypoint) {
        const data = [
            waypoint.num,
            waypoint.lng & 0xFF, (waypoint.lng >> 8) & 0xFF, (waypoint.lng >> 16) & 0xFF, (waypoint.lng >> 24) & 0xFF,
            waypoint.lat & 0xFF, (waypoint.lat >> 8) & 0xFF, (waypoint.lat >> 16) & 0xFF, (waypoint.lat >> 24) & 0xFF,
            waypoint.alt & 0xFF, (waypoint.alt >> 8) & 0xFF, (waypoint.alt >> 16) & 0xFF, (waypoint.alt >> 24) & 0xFF,
            waypoint.spd & 0xFF, (waypoint.spd >> 8) & 0xFF,
            waypoint.yaw & 0xFF, (waypoint.yaw >> 8) & 0xFF,
            waypoint.fun, waypoint.cmd1, waypoint.cmd2, waypoint.cmd3, waypoint.cmd4
        ];
        return this.buildFrame(this.ADDR_FC, 0x61, data);
    }

    buildRealtimeCtrlFrame(ctrlRol, ctrlPit, ctrlThr, ctrlYawDps, ctrlSpdX, ctrlSpdY, ctrlSpdZ) {
        const data = [];
        data.push((ctrlRol * 100) & 0xFF);
        data.push(((ctrlRol * 100) >> 8) & 0xFF);
        data.push((ctrlPit * 100) & 0xFF);
        data.push(((ctrlPit * 100) >> 8) & 0xFF);
        data.push(ctrlThr & 0xFF);
        data.push((ctrlThr >> 8) & 0xFF);
        data.push(ctrlYawDps & 0xFF);
        data.push((ctrlYawDps >> 8) & 0xFF);
        data.push(ctrlSpdX & 0xFF);
        data.push((ctrlSpdX >> 8) & 0xFF);
        data.push(ctrlSpdY & 0xFF);
        data.push((ctrlSpdY >> 8) & 0xFF);
        data.push(ctrlSpdZ & 0xFF);
        data.push((ctrlSpdZ >> 8) & 0xFF);
        return this.buildFrame(this.ADDR_FC, 0x41, data);
    }

    arm() {
        return this.buildCMDFrame(0x10, 0x00, 0x01);
    }

    disarm() {
        return this.buildCMDFrame(0x10, 0x00, 0x02);
    }

    hover() {
        return this.buildCMDFrame(0x10, 0x00, 0x04);
    }

    takeoff(height) {
        const h = height || 0;
        return this.buildCMDFrame(0x10, 0x00, 0x05, h & 0xFF, (h >> 8) & 0xFF);
    }

    landing() {
        return this.buildCMDFrame(0x10, 0x00, 0x06);
    }

    returnHome() {
        return this.buildCMDFrame(0x10, 0x00, 0x07);
    }

    accCalibrate() {
        return this.buildCMDFrame(0x00, 0x01);
    }

    gyroCalibrate() {
        return this.buildCMDFrame(0x00, 0x02);
    }

    levelCalibrate() {
        return this.buildCMDFrame(0x00, 0x03);
    }

    magCalibrate() {
        return this.buildCMDFrame(0x00, 0x04);
    }

    accSixSideCalibrate() {
        return this.buildCMDFrame(0x00, 0x05);
    }

    setFlyMode(mode) {
        return this.buildCMDFrame(0x01, 0x01, mode);
    }

    getFlightData() {
        return this.flightData;
    }

    getPIDParams() {
        return this.pidParams;
    }
}

window.ProtocolParser = ProtocolParser;
