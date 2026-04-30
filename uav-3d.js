// 3D姿态可视化模块 - 使用Three.js

class UAV3DVisualizer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error('找不到3D容器:', containerId);
            return;
        }

        console.log('3D容器尺寸:', this.container.clientWidth, 'x', this.container.clientHeight);

        // 如果容器尺寸为0，设置默认尺寸
        if (this.container.clientWidth === 0 || this.container.clientHeight === 0) {
            console.warn('3D容器尺寸为0，尝试强制设置');
            this.container.style.width = '100%';
            this.container.style.height = '300px';
            this.container.style.minHeight = '300px';
        }

        // 姿态角
        this.roll = 0;
        this.pitch = 0;
        this.yaw = 0;
        
        // 螺旋桨旋转开关
        this.propellersSpinning = true;

        // 初始化Three.js场景
        this.initScene();
        this.createUAV();
        this.createEnvironment();
        this.animate();

        // 响应窗口大小变化
        window.addEventListener('resize', () => this.onWindowResize());
        
        console.log('3D初始化完成');
    }

    // 初始化场景
    initScene() {
        // 场景
        this.scene = new THREE.Scene();

        // 确保容器有尺寸
        const width = this.container.clientWidth || 400;
        const height = this.container.clientHeight || 300;
        console.log('渲染器尺寸:', width, 'x', height);

        // 相机
        const aspect = width / height;
        this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
        this.camera.position.set(0, 2, 5);
        this.camera.lookAt(0, 0, 0);

        // 渲染器
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(width, height);
        this.renderer.setClearColor(0x667eea, 1);  // 设置背景色，方便看到
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);
        
        console.log('渲染器已添加到容器');

        // 光源
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(5, 10, 7);
        directionalLight.castShadow = true;
        this.scene.add(directionalLight);
    }

    // 创建无人机模型
    createUAV() {
        this.uavGroup = new THREE.Group();

        // 机身中心
        const bodyGeometry = new THREE.BoxGeometry(0.3, 0.1, 0.3);
        const bodyMaterial = new THREE.MeshPhongMaterial({ color: 0x2196F3 });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.castShadow = true;
        this.uavGroup.add(body);

        // 四个机臂
        const armGeometry = new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8);
        const armMaterial = new THREE.MeshPhongMaterial({ color: 0x607D8B });

        // 前后机臂
        const armFB = new THREE.Mesh(armGeometry, armMaterial);
        armFB.rotation.z = Math.PI / 2;
        armFB.position.y = 0.02;
        armFB.castShadow = true;
        this.uavGroup.add(armFB);

        // 左右机臂
        const armLR = new THREE.Mesh(armGeometry, armMaterial);
        armLR.rotation.x = Math.PI / 2;
        armLR.position.y = 0.02;
        armLR.castShadow = true;
        this.uavGroup.add(armLR);

        // 电机和螺旋桨
        const motorPositions = [
            { x: 0.6, z: 0.6, color: 0xFF5722 },   // 前左
            { x: 0.6, z: -0.6, color: 0xFF5722 },  // 前右
            { x: -0.6, z: -0.6, color: 0xFF5722 }, // 后右
            { x: -0.6, z: 0.6, color: 0xFF5722 }   // 后左
        ];

        this.propellers = [];

        motorPositions.forEach((pos, index) => {
            // 电机座
            const motorMountGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16);
            const motorMaterial = new THREE.MeshPhongMaterial({ color: 0x333333 });
            const motor = new THREE.Mesh(motorMountGeometry, motorMaterial);
            motor.position.set(pos.x, 0.05, pos.z);
            motor.castShadow = true;
            this.uavGroup.add(motor);

            // 螺旋桨
            const propGeometry = new THREE.BoxGeometry(0.5, 0.02, 0.08);
            const propMaterial = new THREE.MeshPhongMaterial({ color: pos.color });
            const propeller = new THREE.Mesh(propGeometry, propMaterial);
            propeller.position.set(pos.x, 0.1, pos.z);
            this.uavGroup.add(propeller);
            this.propellers.push(propeller);
        });

        // 方向指示器 (LED灯)
        const ledGeometry = new THREE.SphereGeometry(0.05, 16, 16);
        const ledMaterial = new THREE.MeshBasicMaterial({ color: 0x4CAF50 });
        const frontLed = new THREE.Mesh(ledGeometry, ledMaterial);
        frontLed.position.set(0, 0.08, 0.35);
        this.uavGroup.add(frontLed);

        const rearLedMaterial = new THREE.MeshBasicMaterial({ color: 0xF44336 });
        const rearLed = new THREE.Mesh(ledGeometry, rearLedMaterial);
        rearLed.position.set(0, 0.08, -0.35);
        this.uavGroup.add(rearLed);

        // 添加到场景
        this.uavGroup.scale.set(1.5, 1.5, 1.5); // 放大飞行器模型
        this.scene.add(this.uavGroup);
    }

    // 创建环境元素
    createEnvironment() {
        // 地面网格
        const gridHelper = new THREE.GridHelper(10, 10, 0x888888, 0x444444);
        gridHelper.position.y = -0.5;
        this.scene.add(gridHelper);

        // 姿态指示环
        const ringGeometry = new THREE.RingGeometry(0.8, 0.85, 32);
        const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide, transparent: true, opacity: 0.5 });
        this.attitudeRing = new THREE.Mesh(ringGeometry, ringMaterial);
        this.attitudeRing.rotation.x = Math.PI / 2;
        this.attitudeRing.position.y = -0.5;
        this.scene.add(this.attitudeRing);
    }

    // 更新姿态角
    updateAttitude(roll, pitch, yaw) {
        this.roll = roll;
        this.pitch = pitch;
        this.yaw = yaw;

        // 更新无人机旋转 (注意角度转弧度)
        // 横滚: 绕X轴
        // 俯仰: 绕Z轴
        // 偏航: 绕Y轴
        this.uavGroup.rotation.x = -this.roll * Math.PI / 180;
        this.uavGroup.rotation.z = this.pitch * Math.PI / 180;
        this.uavGroup.rotation.y = -this.yaw * Math.PI / 180;
    }

    // 窗口大小变化处理
    onWindowResize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    // 动画循环
    animate() {
        requestAnimationFrame(() => this.animate());

        // 螺旋桨旋转动画
        if (this.propellersSpinning) {
            this.propellers.forEach((propeller, index) => {
                const direction = index % 2 === 0 ? 1 : -1;
                propeller.rotation.y += 0.3 * direction;
            });
        }

        // 渲染
        this.renderer.render(this.scene, this.camera);
    }

    // 设置螺旋桨旋转状态
    setPropellersSpinning(spinning) {
        this.propellersSpinning = spinning;
    }

    // 切换螺旋桨旋转状态
    togglePropellers() {
        this.propellersSpinning = !this.propellersSpinning;
        return this.propellersSpinning;
    }

    // 更新姿态数据 (供外部调用)
    setAttitude(roll, pitch, yaw) {
        this.updateAttitude(roll, pitch, yaw);
    }
}

// 导出到全局
window.UAV3DVisualizer = UAV3DVisualizer;
