from docx import Document
from docx.shared import Pt, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml.ns import qn

def set_page_margin(doc, top=3.0, bottom=2.5, left=3.0, right=2.0):
    sections = doc.sections
    for section in sections:
        section.top_margin = Cm(top)
        section.bottom_margin = Cm(bottom)
        section.left_margin = Cm(left)
        section.right_margin = Cm(right)

def set_line_spacing(paragraph, space=1.5):
    paragraph.paragraph_format.line_spacing = space
    paragraph.paragraph_format.line_spacing_rule = WD_LINE_SPACING.MULTIPLE

def add_heading1(doc, text):
    p = doc.add_heading(text, level=1)
    for run in p.runs:
        run.font.size = Pt(16)
        run.font.bold = True
        run.font.name = '黑体'
        run._element.rPr.rFonts.set(qn('w:eastAsia'), '黑体')
    set_line_spacing(p, 1.5)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    return p

def add_heading2(doc, text):
    p = doc.add_heading(text, level=2)
    for run in p.runs:
        run.font.size = Pt(14)
        run.font.bold = True
        run.font.name = '黑体'
        run._element.rPr.rFonts.set(qn('w:eastAsia'), '黑体')
    set_line_spacing(p, 1.5)
    return p

def add_heading3(doc, text):
    p = doc.add_heading(text, level=3)
    for run in p.runs:
        run.font.size = Pt(12)
        run.font.bold = True
        run.font.name = '黑体'
        run._element.rPr.rFonts.set(qn('w:eastAsia'), '黑体')
    set_line_spacing(p, 1.5)
    return p

def add_normal(doc, text):
    p = doc.add_paragraph(text)
    for run in p.runs:
        run.font.size = Pt(12)
        run.font.name = '宋体'
        run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    set_line_spacing(p, 1.5)
    return p

def add_code(doc, code):
    p = doc.add_paragraph()
    run = p.add_run(code)
    run.font.size = Pt(9)
    run.font.name = 'Consolas'
    set_line_spacing(p, 1.0)
    p.paragraph_format.left_indent = Cm(0.5)
    return p

def add_figure_caption(doc, num, caption):
    p = doc.add_paragraph()
    run = p.add_run(f'图 {num}  {caption}')
    run.font.size = Pt(10)
    run.font.name = '宋体'
    run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    run.font.italic = True
    set_line_spacing(p, 1.5)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    return p

def add_table_caption(doc, num, caption):
    p = doc.add_paragraph()
    run = p.add_run(f'表 {num}  {caption}')
    run.font.size = Pt(10)
    run.font.name = '宋体'
    run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    run.font.bold = True
    set_line_spacing(p, 1.5)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    return p

def add_note(doc, text):
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.font.size = Pt(10)
    run.font.italic = True
    run.font.name = '宋体'
    run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    set_line_spacing(p, 1.5)
    return p

def add_list_item(doc, text, number=None):
    p = doc.add_paragraph()
    if number:
        run = p.add_run(f'{number}. {text}')
    else:
        run = p.add_run(f'• {text}')
    for r in p.runs:
        r.font.size = Pt(12)
        r.font.name = '宋体'
        r._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    set_line_spacing(p, 1.5)
    return p

doc = Document()
set_page_margin(doc)

# 摘 要
add_heading1(doc, '摘  要')
add_normal(doc, '本报告主要介绍了小四轴无人机地面站软件的开发过程与实现方法。地面站软件作为无人机系统的人机交互核心，承担着飞行状态监控、参数配置、数据可视化等重要功能。本人负责开发的模块包括：波形显示模块，实现多参数实时曲线的绘制功能，支持横滚角、俯仰角、偏航角，三轴加速度、三轴角速度等十余种飞行参数的波形显示；三维姿态显示模块，利用Three.js图形库实现无人机姿态的三维可视化渲染；姿态仪表模块，采用Canvas二维绘图技术设计飞机驾驶舱风格的人工地平仪。在开发过程中，解决了协议版本不匹配、容器尺寸为零导致渲染失败、数据不显示等多个技术难题，最终完成了具有波形显示、三维姿态可视化、姿态仪表等功能的地面站软件。')
p = doc.add_paragraph()
run = p.add_run('关键词：')
run.font.size = Pt(12)
run.font.bold = True
run.font.name = '黑体'
run._element.rPr.rFonts.set(qn('w:eastAsia'), '黑体')
run2 = p.add_run('小四轴无人机，地面站，Electron，Web前端，通信协议')
run2.font.size = Pt(12)
run2.font.name = '宋体'
run2._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
set_line_spacing(p, 1.5)

# 目录
add_heading1(doc, '目  录')
add_note(doc, '（请在Word中通过"引用→目录"自动生成目录）')

# 1 绪论
add_heading1(doc, '1 绪论')
add_heading2(doc, '1.1 课程设计背景与意义')
add_normal(doc, '小四轴无人机作为一种典型的嵌入式系统应用，在高校电子信息类专业的实践教学中具有重要地位。其涉及飞控算法、传感器融合、无线通信等多个技术领域，能够全面锻炼学生的系统设计能力。')
add_normal(doc, '地面站软件是无人机系统的人机交互中枢，负责接收并解析飞控发送的飞行状态数据，同时将用户的控制指令下发至飞控。在调试阶段，地面站能够帮助开发人员实时观察飞行参数变化趋势；在实际使用中，它又是用户监控无人机状态、配置飞控参数的重要工具。因此，地面站软件的开发是整个无人机系统设计中不可或缺的环节。')
add_normal(doc, '本课程设计以小四轴无人机为载体，要求设计并实现一套完整的地面站软件。通过这一实践环节，学生能够深入理解嵌入式系统与上位机软件之间的通信机制，掌握串口通信协议的设计与实现方法，以及桌面应用开发的基本流程。')
add_heading2(doc, '1.2 小四轴无人机上位机系统概述')
add_normal(doc, '本地面站软件采用分层架构设计，与飞控、遥控器共同构成完整的无人机通信系统。')
add_figure_caption(doc, '1.1', '无人机系统整体架构示意图')
add_normal(doc, '在物理连接层面，飞控与遥控器之间通过nRF24L01无线模块进行通信，遥控器与地面站之间通过有线串口连接。值得注意的是，飞控与地面站之间不存在直接通信链路，所有数据交互均需经过遥控器中转。')
add_normal(doc, '在软件层面，本地面站的开发参考了匿名科创地面站V7.3的设计规范，采用其定义的V7.15通信协议进行数据交互。该协议采用帧头+目标地址+功能码+数据长度+数据内容+双校验的帧结构，具有扩展性强、可靠性高的特点。')
add_heading2(doc, '1.3 本人分工与核心任务')
add_normal(doc, '本课程设计由三人协作完成，本人主要负责地面站软件开发，具体包括以下核心模块的实现：')
add_list_item(doc, '波形显示模块：实现多参数实时曲线的绘制功能，支持横滚角、俯仰角、偏航角，三轴加速度、三轴角速度、磁力计数据，气压高度、融合高度、温度以及传感器状态等的波形显示。波形数据采用200点滚动缓冲区设计，确保显示流畅不卡顿。支持用户在界面上通过复选框选择希望显示的参数类型，最多同时显示六个波形通道。', 1)
add_list_item(doc, '三维姿态显示模块：利用Three.js图形库实现无人机姿态的三维可视化渲染。通过构建包含机身、机臂、电机座、螺旋桨等部件的简化三维模型，实时反映飞控传来的横滚、俯仰、偏航角度变化。模型缩放比例设置为1.5倍，增强视觉辨识度。此外还实现了螺旋桨旋转开关功能，允许用户控制螺旋桨动画的启停，以便更清晰地观察姿态。', 2)
add_list_item(doc, '姿态仪表模块：采用Canvas二维绘图技术，设计了飞机驾驶舱风格的人工地平仪。该仪表以蓝色天空和棕色地面的渐变背景直观展示俯仰角变化，通过外圈刻度显示横滚角度，中心橙色十字线标记水平参考位置，红色三角指示器指向机头方向。', 3)
add_list_item(doc, '参数读写与保存模块：实现了完整的飞控参数管理功能，包括参数读取（0-166号参数）、参数写入（PID参数11-64号）、参数保存至文件（全部保存和勾选保存两种模式）。勾选保存功能允许用户先勾选需要保存的参数项，再执行保存操作，实现选择性保存。保存格式为JSON文件，包含参数ID和对应值。', 4)
add_list_item(doc, '飞控校准指令模块：实现了加速度计校准、陀螺仪校准、惯性校准、高度校准、磁力计校准、六面校准等校准指令的下发功能，以及退出校准指令。用户点击相应按钮即可发送对应指令至飞控。', 5)
add_list_item(doc, '数据监控模块：开发了串口收发数据的实时监控功能，支持HEX格式原始数据和时间戳显示，具备解析数据的可读化展示，以及统计信息（收发字节数、帧数、错误数）的实时更新。', 6)
add_normal(doc, '本人在开发过程中完成了V7.15通信协议的解析模块实现，支持惯性传感器数据、姿态数据、GPS数据、电源数据、电机PWM等多种帧类型的解析与处理。')
add_heading2(doc, '1.4 设计目标与技术指标')
add_normal(doc, '功能性目标：')
add_normal(doc, '• 实现飞控状态的实时显示功能，包括姿态角、高度、速度、GPS位置等核心飞行参数')
add_normal(doc, '• 完成PID参数的读取、修改、保存等完整生命周期管理')
add_normal(doc, '• 支持飞控校准指令的下发，包括加速度计校准、陀螺仪校准、磁力计校准等')
add_normal(doc, '• 实现飞行模式的配置与切换功能')
add_normal(doc, '• 提供实时波形显示能力，支持多通道数据同时绘制')
add_normal(doc, '• 构建三维姿态可视化系统，直观展示飞行器空间姿态')
add_normal(doc, '性能指标（来源于实际代码实现）：')
add_normal(doc, '• 波形数据采用200点滚动缓冲区设计，超出后自动移除旧数据')
add_normal(doc, '• 串口通信支持9600~921600 bps多种标准波特率，实际测试中使用500000 bps')
add_normal(doc, '• 3D可视化采用Three.js WebGL渲染，容器尺寸默认300px高度')
add_normal(doc, '• 姿态仪表采用Canvas 2D渲染，画布尺寸300×300像素')
add_normal(doc, '可靠性目标：')
add_normal(doc, '• 通信链路中断时软件保持正常运行，不出现崩溃或死机')
add_normal(doc, '• 具备数据帧校验和重传机制，确保关键指令的可靠传输')
add_normal(doc, '• 对异常数据进行容错处理，不影响主程序运行')

# 2 技术选型
add_heading1(doc, '2 上位机系统技术选型与基础')
add_note(doc, '【请在此处插入分页符】')
add_heading2(doc, '2.1 开发平台与语言')
add_normal(doc, '本地面站软件开发选用以下技术栈：')
add_normal(doc, '桌面应用框架Electron：根据工程文件package.json可知，本项目采用Electron框架进行桌面应用开发。Electron是由GitHub开发的开源框架，它允许使用Web技术（HTML、CSS、JavaScript）构建跨平台的桌面应用程序。本项目使用的版本为Electron 28.0.0。')
add_normal(doc, '选择Electron的原因主要有以下几点：首先，地面站软件界面需要展示波形图、三维模型等复杂图形，Web技术在图形渲染方面具有成熟的技术积累；其次，Electron内置了Chromium浏览器内核，能够保证界面在不同Windows版本上的一致性；再者，其采用的Node.js运行时环境便于实现串口通信等系统级功能。')
add_normal(doc, '串口通信库serialport：为了实现与飞控的串口通信，项目引入了serialport库（版本12.0.0）。该库提供了跨平台的串口访问能力，支持设置波特率、数据位、停止位、校验位等参数。在Windows平台上，serialport通过调用Windows API实现串口操作。')
add_normal(doc, '三维图形库Three.js：三维姿态可视化模块采用Three.js实现。Three.js是一个用于在Web浏览器中创建3D图形的JavaScript库，它对WebGL API进行了封装，提供了更简洁的开发接口。本项目使用的版本为R128。')
add_normal(doc, '前端标记语言与样式：HTML5 + CSS3。用户界面使用HTML5构建，样式采用CSS3实现。')
add_normal(doc, 'JavaScript版本：ES6+。主要业务逻辑使用JavaScript编写，采用ES6+语法标准，包括类（class）、箭头函数、模板字符串、let/const声明等现代特性。')
add_normal(doc, '开发工具：根据package.json中的配置，项目使用npm作为包管理工具，electron-builder用于应用打包发布。')
add_heading2(doc, '2.2 通信协议')
add_note(doc, '【请在此处插入分页符】')
add_normal(doc, '本地面站软件采用匿名科创定义的V7.15通信协议与飞控进行数据交互。该协议是在V4.5协议基础上的升级版本，对帧结构和功能码进行了优化调整。')
add_heading3(doc, '2.2.1 帧结构')
add_normal(doc, 'V7.15协议的帧结构由七个字段组成：')
add_table_caption(doc, '2.1', 'V7.15协议帧结构')
table = doc.add_table(rows=8, cols=4)
table.style = 'Table Grid'
headers = ['字段', '名称', '长度', '说明']
for i, header in enumerate(headers):
    table.rows[0].cells[i].text = header
data = [
    ('HEAD', '帧头', '1字节', '固定值0xAA'),
    ('D_ADDR', '目标地址', '1字节', '本帧数据发送到哪个设备'),
    ('ID', '功能码', '1字节', '表示本帧数据的功能类型'),
    ('LEN', '数据长度', '1字节', '表示数据内容字段的长度'),
    ('DATA', '数据内容', 'n字节', '具体数据，采用小端模式'),
    ('SC', '和校验', '1字节', 'SUM CHECK'),
    ('AC', '附加校验', '1字节', 'ADD CHECK'),
]
for i, row_data in enumerate(data):
    for j, cell_data in enumerate(row_data):
        table.rows[i+1].cells[j].text = cell_data
add_normal(doc, '从代码protocol.js中的实现可以看出，接收缓冲区大小设置为100字节（new Uint8Array(100)），帧头固定为0xAA。')
add_heading3(doc, '2.2.2 校验算法')
add_normal(doc, '协议采用双校验机制确保数据传输的可靠性，具体计算方法如下：')
add_normal(doc, '和校验（SC）：从帧头开始到数据区结束，对每一字节进行累加操作，只取低8位。')
add_normal(doc, '附加校验（AC）：在进行和校验累加的同时，将每次的累加结果再次累加，只取低8位。')
add_normal(doc, '从代码中可以看到双校验的实现逻辑：')
add_code(doc, '''let sumCheck = 0;
let addCheck = 0;
for (let i = 0; i < frameLength - 2; i++) {
    sumCheck += this.rxBuffer[i];
    addCheck += sumCheck;
}
sumCheck &= 0xFF;
addCheck &= 0xFF;''')
add_normal(doc, '若接收到的SC和AC与计算值不符，则该帧被视为无效数据并丢弃。')
add_heading3(doc, '2.2.3 数据类型与精度')
add_normal(doc, '协议中所有多字节数据类型均采用小端模式（低字节在前）传输。浮点数类型数据通过放大整数倍的方式进行传输以提高效率，例如姿态角精度为0.01度时，实际传输值为角度值乘以100。')
add_heading3(doc, '2.2.4 核心帧类型')
add_normal(doc, '根据protocol.js中的实现，本地面站支持以下主要数据帧的解析：')
add_table_caption(doc, '2.2', '主要数据帧类型')
table2 = doc.add_table(rows=11, cols=3)
table2.style = 'Table Grid'
headers2 = ['功能码', '名称', '说明']
for i, header in enumerate(headers2):
    table2.rows[0].cells[i].text = header
data2 = [
    ('0x01', '惯性传感器数据', '三轴加速度、三轴陀螺仪、震动状态'),
    ('0x02', '传感器扩展数据', '磁力计、气压高度、温度、传感器状态'),
    ('0x03', '飞控姿态', '横滚角、俯仰角、偏航角（欧拉角格式）'),
    ('0x05', '高度数据', '融合高度、附加高度、测距状态'),
    ('0x06', '飞控运行模式', '模式、锁定状态、指令信息'),
    ('0x07', '飞行速度', '三轴速度'),
    ('0x0D', '电压电流', '电池电压、电流'),
    ('0x20', 'PWM控制量', '8路电机输出'),
    ('0x30', 'GPS传感器', '经纬度、高度、速度、精度等信息'),
    ('0x40', '遥控器数据', '10个通道的遥控值'),
]
for i, row_data in enumerate(data2):
    for j, cell_data in enumerate(row_data):
        table2.rows[i+1].cells[j].text = cell_data
add_heading3(doc, '2.2.5 下行指令帧')
add_normal(doc, '地面站向飞控发送指令时，需要构建特定格式的帧。从代码buildFrame函数可以看出，下行帧的构建流程包括：填充帧头、目标地址、功能码、数据长度、数据内容，最后计算并添加SC和AC校验。')
add_heading2(doc, '2.3 上位机整体架构')
add_note(doc, '【请在此处插入分页符】')
add_heading3(doc, '2.3.1 模块划分')
add_normal(doc, '从工程文件的组织结构可以看出，本地面站软件采用模块化设计，各模块职责明确：')
add_table_caption(doc, '2.3', '主要模块文件说明')
table3 = doc.add_table(rows=6, cols=2)
table3.style = 'Table Grid'
headers3 = ['文件', '功能说明']
for i, header in enumerate(headers3):
    table3.rows[0].cells[i].text = header
data3 = [
    ('protocol.js', '通信协议解析，负责数据帧的接收、校验、解析'),
    ('app.js', '主应用程序，包含串口管理、界面逻辑、业务流程控制'),
    ('uav-3d.js', 'Three.js 三维可视化模块'),
    ('attitude-indicator.js', 'Canvas 二维姿态仪表模块'),
    ('index.html', '页面结构定义'),
]
for i, row_data in enumerate(data3):
    for j, cell_data in enumerate(row_data):
        table3.rows[i+1].cells[j].text = cell_data
add_heading3(doc, '2.3.2 数据流设计')
add_normal(doc, '整体数据流采用"串口接收→协议解析→数据更新→界面渲染"的设计思路。')
add_normal(doc, '当串口有数据到达时，ProtocolParser类通过状态机逐字节解析数据帧，完成校验后根据功能码调用相应的解析函数。解析得到的数据存储在flightData对象中，并通过回调函数通知界面更新。')
add_normal(doc, '从代码app.js中可以看到，波形数据的更新流程为：接收数据帧 → 提取各通道数值 → 调用addWaveformData函数将数据压入滚动缓冲区 → 触发Canvas重绘。')
add_heading3(doc, '2.3.3 双模式支持')
add_normal(doc, '为了适应不同的使用场景，程序支持Electron桌面应用和Web浏览器两种运行模式。通过检测window.isElectron标志位判断当前环境，并加载相应的串口通信模块：')
add_code(doc, '''if (this.isElectron) {
    // 使用 Electron 的 serialport API
    this.setupElectronSerialCallbacks();
} else {
    // 使用浏览器的 Web Serial API
    this.reader = this.serialPort.readable.getReader();
    this.readLoop();
}''')
add_heading3(doc, '2.3.4 界面布局')
add_normal(doc, '从index.html的结构可知，地面站界面采用标签页式布局，主要分为"飞控状态"和"飞控设置"两大模块。飞控状态页面包含三维姿态显示、姿态仪表、传感器数据、GPS信息等卡片；飞控设置页面包含参数配置、校准指令等功能区域。')

# 3 核心功能实现
add_heading1(doc, '3 核心功能实现')
add_note(doc, '【请在此处插入分页符】')
add_heading2(doc, '3.1 波形显示模块')
add_note(doc, '【此处需要用户提供界面截图：波形显示页面全图，显示多条曲线同时绘制】')
add_normal(doc, '波形显示模块负责实时绘制飞行参数的变化曲线，帮助用户直观观察数据波动趋势。该模块是本人在课程设计中负责开发的核心功能之一。')
add_heading3(doc, '3.1.1 多参数实时曲线绘制')
add_normal(doc, '从代码分析可知，波形显示模块的数据来源分为两类：一是从协议解析模块直接接收的姿态角、传感器数据等飞控数据；二是用户自定义数据（userData）。')
add_normal(doc, '数据接收流程为：当ProtocolParser解析到包含波形数据的帧时，调用updateWaveform函数。该函数根据数据类型分别调用addWaveformData函数，将数据压入对应的滚动缓冲区。')
add_normal(doc, '滚动缓冲区的实现逻辑位于addWaveformData函数中：')
add_code(doc, '''addWaveformData(type, value) {
    if (this.waveformConfig.waveformData[type]) {
        this.waveformConfig.waveformData[type].push(value);
        if (this.waveformConfig.waveformData[type].length >
            this.waveformConfig.waveformMaxPoints) {
            this.waveformConfig.waveformData[type].shift();
        }
    }
}''')
add_normal(doc, '每压入一个新数据点时，先判断缓冲区长度是否已达到上限（200点）。若超过，则移除最早的数据（shift操作），确保缓冲区始终保持固定长度。这种设计既能保证显示的数据量足够观察趋势，又不会因数据持续累积导致内存占用过大。')
add_heading3(doc, '3.1.2 参数选择功能')
add_normal(doc, '为满足不同调试场景的需求，波形显示模块支持多参数同时选择。从updateWaveformSelection函数可知，参数选择通过复选框实现，用户可在界面上勾选希望显示的参数类型。')
add_normal(doc, '模块支持显示的参数类型包括：')
add_table_caption(doc, '3.1', '波形显示支持参数类型')
table4 = doc.add_table(rows=9, cols=3)
table4.style = 'Table Grid'
headers4 = ['参数类型', '数据标签', '说明']
for i, header in enumerate(headers4):
    table4.rows[0].cells[i].text = header
data4 = [
    ('姿态角', 'FC_ATT_ROL/FC_ATT_PIT/FC_ATT_YAW', '横滚、俯仰、偏航角'),
    ('加速度', 'FC_ACC_X/Y/Z', '三轴加速度计原始值'),
    ('角速度', 'FC_GYR_X/Y/Z', '三轴陀螺仪原始值'),
    ('磁力计', 'FC_MAG_X/Y/Z', '三轴磁力计原始值'),
    ('高度', 'ALT_BAR/ALT_FU', '气压高度、融合高度'),
    ('温度', 'TMP', '传感器温度'),
    ('状态', 'FC_STA_SHOCK/FC_STA_BAR/FC_STA_MAG', '传感器状态标志'),
]
for i, row_data in enumerate(data4):
    for j, cell_data in enumerate(row_data):
        table4.rows[i+1].cells[j].text = cell_data
add_heading3(doc, '3.1.3 同图多曲线显示与图例、坐标轴设计')
add_normal(doc, '波形绘制功能通过drawWaveforms函数实现。Canvas画布尺寸通过resizeWaveformCanvas函数动态调整，确保画布填满容器区域。')
add_normal(doc, '绘制时首先绘制背景网格，为方便观察数据大小，水平方向划分10等分，垂直方向划分4等分。网格线采用半透明灰色，避免遮挡数据曲线。')
add_normal(doc, '多曲线采用不同的颜色区分，颜色映射表定义于updateWaveformSelection函数中：')
add_code(doc, '''const colorMap = {
    'userData': '#ef4444',  // 红色
    'roll': '#22c55e',      // 绿色
    'pitch': '#3b82f6',    // 蓝色
    'yaw': '#f59e0b',       // 橙色
    'accX': '#8b5cf6',     // 紫色
    // ... 其他颜色
};''')
add_normal(doc, '每条曲线的绘制逻辑为：遍历数据点数组，以当前点的索引作为X轴位置（映射到画布宽度），以数据值映射到Y轴高度。为保证不同量纲的数据能在同一坐标系中正常显示，Y轴范围根据所有选中曲线的最大最小值动态计算。')
add_normal(doc, '曲线绘制完成后，在图例区域显示各颜色对应的参数名称和当前数值，实现数据可视化与数值显示的一体化。')
add_heading2(doc, '3.2 参数读写模块')
add_note(doc, '【此处需要用户提供界面截图：参数配置页面全图】')
add_normal(doc, '参数读写模块负责实现飞控参数的读取、修改、保存等操作，是地面站的核心控制功能之一。')
add_heading3(doc, '3.2.1 参数读取功能')
add_normal(doc, '参数读取功能支持读取0-166号全部参数。读取流程为：用户点击"读取信息"按钮后，地面站按顺序发送参数读取请求帧（功能码0xE1），飞控返回包含参数值的响应帧（功能码0xE2）。协议解析模块根据响应帧中的参数ID更新界面上对应输入框的值。')
add_normal(doc, '参数表采用折叠分组设计，将参数划分为设备信息（0-10）、PID参数（11-64）、其他参数（65-100）、预留参数（101-150）、滤波/融合参数（151-166）五个分组，方便用户查找和操作。')
add_heading3(doc, '3.2.2 参数写入功能')
add_normal(doc, '参数写入功能支持写入11-64号PID参数。用户修改参数值后点击"写入参数"按钮，地面站构建参数写入帧（功能码0xE2），每条参数写入间隔50毫秒发送。飞控收到写入请求后更新内存中的参数值。')
add_heading3(doc, '3.2.3 参数保存功能')
add_normal(doc, '为满足不同场景需求，模块实现了两种参数保存模式：')
add_normal(doc, '全部保存模式：点击"全部保存"按钮后，系统将读取当前界面上所有0-166号参数的值，生成JSON格式文件并触发浏览器下载。文件名格式为"飞控参数_日期.json"。')
add_normal(doc, '勾选保存模式：点击"勾选保存"按钮后，用户可通过表格中的复选框勾选需要保存的参数项。界面提供了全选复选框，可一键选中或取消所有参数。再次点击"勾选保存"按钮后，仅保存勾选的参数至文件，文件名格式为"飞控参数_勾选_日期.json"。')
add_heading3(doc, '3.2.4 参数加载功能')
add_normal(doc, '点击"从文件加载"按钮后，用户可选择之前保存的JSON格式参数文件。系统解析文件内容后，将参数值回填至界面对应的输入框中。加载完成后日志区域显示成功加载的参数数量。')
add_heading2(doc, '3.3 三维显示模块')
add_note(doc, '【请在此处插入分页符】')
add_note(doc, '【此处需要用户提供界面截图：3D姿态显示区域特写】')
add_normal(doc, '三维显示模块利用Three.js图形库实现无人机姿态的三维可视化渲染，使用户能够直观地观察飞行器在空间中的姿态变化。')
add_heading3(doc, '3.3.1 Three.js场景初始化')
add_normal(doc, '从uav-3d.js文件可知，Three.js场景初始化包括以下步骤：')
add_normal(doc, '首先创建场景（Scene）、相机（PerspectiveCamera）和渲染器（WebGLRenderer）。相机采用透视投影，视野角度45度，位置设置在飞行器斜上方，能够完整观察飞行器模型。')
add_normal(doc, '渲染器设置为抗锯齿开启，并启用阴影映射以增强立体感。渲染器的尺寸与容器元素尺寸保持一致，当容器尺寸为0时（如页面初始加载时），会设置默认宽度和高度。')
add_normal(doc, '场景中添加了环境光（AmbientLight）和方向光（DirectionalLight），保证模型各面都有足够照度的同时形成一定的明暗对比。')
add_heading3(doc, '3.3.2 无人机三维模型构建')
add_normal(doc, '无人机三维模型由createUAV函数构建，采用简化模型设计，包括以下部件：')
add_table_caption(doc, '3.2', '无人机三维模型部件')
table5 = doc.add_table(rows=6, cols=3)
table5.style = 'Table Grid'
headers5 = ['部件', '几何体', '说明']
for i, header in enumerate(headers5):
    table5.rows[0].cells[i].text = header
data5 = [
    ('机身', 'BoxGeometry', '中心主体，尺寸0.3×0.1×0.3'),
    ('机臂', 'CylinderGeometry', '前后、左右交叉的两根'),
    ('电机座', 'CylinderGeometry', '四角各有1个'),
    ('螺旋桨', 'BoxGeometry', '四角各有2片，共8片'),
    ('LED灯', 'SphereGeometry', '机头绿色、机尾红色各1个'),
]
for i, row_data in enumerate(data5):
    for j, cell_data in enumerate(row_data):
        table5.rows[i+1].cells[j].text = cell_data
add_normal(doc, '机身和机臂使用蓝色材质，电机座使用深灰色材质，螺旋桨使用橙色材质以提高辨识度。整个模型组通过scale.set(1.5, 1.5, 1.5)放大1.5倍，增强显示效果。')
add_heading3(doc, '3.3.3 姿态更新与动画')
add_normal(doc, '姿态更新通过setAttitude方法实现，该方法接收从协议解析传来的横滚角、俯仰角、偏航角三个参数。')
add_normal(doc, 'Three.js中姿态变换采用欧拉角方式，通过setRotationFromEuler方法设置旋转。旋转顺序设置为XYZ，与飞控协议中的定义保持一致。')
add_normal(doc, '动画循环通过requestAnimationFrame实现，驱动螺旋桨持续旋转。螺旋桨旋转角度随时间累加，视觉上呈现飞行器待机的状态。')
add_heading3(doc, '3.3.4 姿态仪表设计')
add_note(doc, '【此处需要用户提供界面截图：姿态仪表显示效果】')
add_normal(doc, '姿态仪表模块采用Canvas 2D绘图技术实现，设计灵感来源于飞机驾驶舱中的人工地平仪。')
add_normal(doc, '仪表盘采用圆形设计，半径根据画布尺寸动态计算。绘制时首先通过clip方法创建圆形裁剪区域，确保天空和地面的渐变填充不会超出圆形范围。')
add_normal(doc, '天空与地面的分界线（人工地平线）随俯仰角变化而上下移动。分界线的Y轴偏移量计算公式为pitchOffset = pitch * 2，即俯仰角每变化1度，分界线移动2像素。')
add_normal(doc, '横滚角通过整个绘图区域的旋转实现。旋转角度等于当前横滚角值（单位转换为弧度），旋转中心为仪表盘中心点。')
add_normal(doc, '外圈刻度用于指示横滚角度值，刻度范围0-330度，每30度标注一次数值。中心十字线采用橙色，便于识别水平参考。')
add_normal(doc, '红色三角指示器固定指向机头方向，不随横滚角旋转，为飞行员提供航向参考。')
add_note(doc, '【此处需要用户提供界面截图：俯仰角和横滚角变化时的仪表效果】')
add_heading2(doc, '3.4 数据监控模块')
add_note(doc, '【请在此处插入分页符】')
add_note(doc, '【此处需要用户提供界面截图：数据监控页面，接收和发送区域】')
add_normal(doc, '数据监控模块提供串口收发数据的实时显示功能，帮助开发者调试通信链路。')
add_heading3(doc, '3.4.1 原始数据HEX显示')
add_normal(doc, '接收数据区域以HEX格式显示串口收到的每一个字节。显示内容包括时间戳和16进制数据。')
add_normal(doc, '数据显示带有自动换行功能，当内容超过显示区域时会自动清空早期数据，避免内存持续增长。')
add_heading3(doc, '3.4.2 解析数据显示')
add_normal(doc, '除了原始HEX数据，监控界面还显示解析后的可读数据。解析数据以卡片形式展示，不同类型的数据使用不同的颜色标识。错误信息（如校验失败）使用红色背景醒目提示。')

# 4 系统调试与结果分析
add_heading1(doc, '4 系统调试与结果分析')
add_note(doc, '【请在此处插入分页符】')
add_heading2(doc, '4.1 调试环境搭建')
add_note(doc, '【此处需要用户补充：实际使用的电脑配置、操作系统版本】')
add_normal(doc, '调试过程中使用的硬件环境包括：STM32F4系列飞控板一块、USB转串口模块一根、PC端调试主机一台。')
add_normal(doc, '软件环境方面，地面站开发环境采用Node.js作为运行时，Electron 28.0.0作为桌面应用框架。测试固件由老师提供，预先烧录至飞控板中，能够以固定频率向上位机发送测试数据。')
add_note(doc, '【此处需要用户补充：实际使用的波特率是多少】')
add_normal(doc, '串口通信参数设置为：波特率500000 bps，数据位8位，停止位1位，无校验位。')
add_heading2(doc, '4.2 波形显示功能测试')
add_note(doc, '【此处需要用户提供截图：波形显示页面，实际运行时的截图】')
add_normal(doc, '波形显示功能测试的主要目标是验证多通道数据能否正确接收并实时绘制。')
add_normal(doc, '测试方法：连接飞控后，在界面上勾选多个波形参数（横滚角、俯仰角、偏航角），观察Canvas画布上是否有曲线绘制。')
add_normal(doc, '测试过程中遇到的问题及解决方案：')
add_normal(doc, '问题一：波形不显示')
add_normal(doc, '初期测试时，勾选波形参数后画布始终空白。排查发现updateWaveformSelection函数在初始化时无法获取到复选框元素，原因是该函数在DOM加载完成前就被调用。')
add_normal(doc, '解决方案：在app.js中将波形选择初始化代码移至initUI函数中，确保DOM元素加载完成后再执行复选框绑定。')
add_normal(doc, '问题二：数据显示卡顿')
add_normal(doc, '长时间运行后，波形刷新出现明显卡顿。排查发现滚动缓冲区容量设置过大，导致Canvas重绘时遍历的数据点过多。')
add_normal(doc, '解决方案：将waveformMaxPoints从500点调整为200点，在保证足够观察窗口的同时确保刷新流畅。')
add_normal(doc, '测试结果：波形显示功能正常，勾选的三轴姿态角均能实时绘制，曲线颜色区分清晰，无明显延迟。')
add_heading2(doc, '4.3 三维姿态显示功能测试')
add_note(doc, '【此处需要用户提供截图：3D姿态显示区域，实际运行时的截图】')
add_normal(doc, '三维姿态显示功能测试的主要目标是验证Three.js模型能否正常渲染，并随飞控数据更新而变化。')
add_normal(doc, '测试方法：切换至"飞控状态"标签页，观察左侧3D模型区域是否有无人机模型显示。手动改变飞控板姿态，观察模型是否同步变化。')
add_normal(doc, '测试过程中遇到的问题及解决方案：')
add_normal(doc, '问题一：打包后3D模型不显示')
add_normal(doc, '开发模式下（npm start）3D显示正常，但打包成exe后3D区域一片空白。排查发现three.min.js文件未被正确打包进asar文件中。')
add_normal(doc, '解决方案：在package.json的files字段中添加"three.min.js"，确保该文件被包含在打包配置中。')
add_normal(doc, '问题二：容器尺寸为0导致渲染失败')
add_normal(doc, '3D模型在某些情况下无法正常渲染，控制台报错"Invalid dimensions"。排查发现页面初始加载时"飞控状态"标签页并非默认激活状态，其内部容器的clientWidth和clientHeight均为0。')
add_normal(doc, '解决方案：将3D初始化延迟到用户切换到"飞控状态"标签页时执行，通过setTimeout延迟100毫秒，确保容器尺寸已经正确计算。')
add_normal(doc, '测试结果：3D姿态显示功能正常，无人机模型能够正确渲染，螺旋桨呈现旋转动画，姿态角变化时模型能够同步更新。')
add_heading2(doc, '4.4 姿态仪表功能测试')
add_note(doc, '【此处需要用户提供截图：姿态仪表显示区域，实际运行时的截图】')
add_normal(doc, '姿态仪表功能测试的主要目标是验证Canvas绘制的二维仪表盘能否正确反映飞行器姿态。')
add_normal(doc, '测试方法：切换至"飞控状态"标签页，观察右侧姿态仪表区域是否显示人工地平仪。改变飞控板俯仰角，观察蓝色天空与棕色地面的交界线是否随之上下移动；改变横滚角，观察整个仪表盘是否相应旋转。')
add_normal(doc, '测试过程中遇到的问题及解决方案：')
add_normal(doc, '问题：俯仰角较大时露出黑色背景')
add_normal(doc, '当俯仰角超过正负30度时，天空与地面的交界线会移出圆形仪表盘范围，露出仪表盘外的黑色背景，影响视觉效果。')
add_normal(doc, '排查：attitude-indicator.js中的绘制区域与裁剪区域大小相同，当俯仰偏移量较大时，渐变填充无法完全覆盖裁剪区域。')
add_normal(doc, '解决方案：增大绘制区域面积，将fillRect的参数从radius * 2调整为radius * 3，确保在任何俯仰角度下都有足够的填充范围覆盖裁剪区域。')
add_normal(doc, '测试结果：姿态仪表功能正常，天空/地面渐变背景随俯仰角变化而变化，外圈刻度随横滚角旋转，中心十字线和红色三角指示器位置正确。')
add_heading2(doc, '4.5 保存数据功能测试')
add_normal(doc, '保存数据功能测试的主要目标是验证参数保存和加载功能是否正常工作。')
add_normal(doc, '测试方法：首先点击"读取信息"按钮获取飞控当前参数，然后点击"全部保存"按钮，观察是否弹出文件下载对话框；接着切换至参数表格，勾选部分参数后点击"勾选保存"按钮，验证保存的文件内容是否仅包含勾选的参数；最后点击"从文件加载"按钮，选择之前保存的文件，验证参数值是否正确回填至界面。')
add_normal(doc, '测试过程中遇到的问题及解决方案：')
add_normal(doc, '问题一：勾选保存后复选框状态不正确')
add_normal(doc, '初期测试时，发现参数表格中每行参数前的复选框在展开或折叠分组时会出现位置错乱或状态丢失的问题。')
add_normal(doc, '排查：检查initPIDTable函数中复选框的HTML结构生成代码，发现复选框的td单元格未设置唯一标识，在复杂表格结构中容易被混淆。')
add_normal(doc, '解决方案：确保每个复选框对应唯一的参数ID行，并通过param-row类名建立正确的DOM关联关系。')
add_normal(doc, '问题二：分组表头占列不正确')
add_normal(doc, '分组表头（用于显示分组名称如"设备信息"、"PID参数"等）的单元格原本colspan设置为5，但实际表格有6列（复选框、序号、参数名称、参数值、参数范围、说明），导致表头无法占满整行。')
add_normal(doc, '解决方案：将group-header-cell的colspan值从5改为6，使其正确占满包括"说明"列在内的全部列。')
add_normal(doc, '测试结果：全部保存和勾选保存功能均正常工作。全部保存生成包含167个参数（0-166号）的JSON文件；勾选保存仅保存用户勾选的参数项，文件内容正确；文件加载功能能够正确解析JSON文件并回填参数值至界面。')
add_heading2(doc, '4.6 通信协议调试')
add_normal(doc, '通信协议调试是开发过程中耗时最长的环节，主要解决了以下问题：')
add_normal(doc, '问题一：协议版本不匹配')
add_normal(doc, '现象：连接串口后日志持续显示"数据帧校验失败"，但串口连接本身成功。')
add_normal(doc, '排查：使用十六进制查看器观察单片机发送的原始数据，发现帧格式为AA AF 03 ...，而代码中protocol.js的解析逻辑期望的是AA AA ...格式。')
add_normal(doc, '原因：老师提供的测试固件使用V7协议，而原有代码是为V4.5协议编写的。V7协议相比V4.5协议的主要区别是使用单字节帧头而非双字节帧头，且增加了目标地址字段。')
add_normal(doc, '解决方案：完全重写protocol.js中的状态机逻辑，将第二帧头字节改为目标地址处理，同时在帧尾增加一字节的附加校验（AC）。')
add_normal(doc, '问题二：波特率配置错误')
add_normal(doc, '现象：串口显示连接成功，但没有任何数据接收。')
add_normal(doc, '排查：检查飞控固件代码发现波特率设置为500000 bps，而地面站默认波特率为115200 bps。')
add_normal(doc, '解决方案：在波特率下拉选项中添加500000 bps选项并设为默认值。')
add_normal(doc, '问题三：Web模式下接收数据不显示')
add_normal(doc, '现象：Electron桌面版本数据监控正常，但Web浏览器版本接收数据区域始终空白。')
add_normal(doc, '排查：检查readLoop函数发现Web模式（使用Web Serial API）和Electron模式（使用electronSerial API）是两套独立的代码路径。Web模式的readLoop中只调用了parser.parseByte()进行协议解析，缺少将数据送入监控显示的addRxData()调用。')
add_normal(doc, '解决方案：在readLoop函数的Web分支中添加this.addRxData(Array.from(value))调用，确保接收数据同时用于协议解析和界面显示。')
add_heading2(doc, '4.7 应用打包测试')
add_note(doc, '【此处需要用户提供截图：打包后的exe文件运行截图】')
add_normal(doc, '应用打包测试的主要目标是验证打包后的exe文件能否在脱离开发环境的Windows系统上正常运行。')
add_normal(doc, '打包命令：npm run build')
add_normal(doc, '打包过程中遇到的问题：')
add_normal(doc, '问题：打包文件被占用导致构建失败')
add_normal(doc, '现象：执行打包命令时报错"Access is denied"，提示d3dcompiler_47.dll等文件无法访问。')
add_normal(doc, '原因：之前运行的Electron进程未完全退出，仍在占用release目录下的文件。')
add_normal(doc, '解决方案：使用任务管理器手动结束所有electron.exe进程，或重启电脑后重新执行打包命令。')
add_normal(doc, '打包结果验证：')
add_normal(doc, '打包完成后，将生成的win-unpacked文件夹复制到另一台电脑测试。验证项目包括：')
add_normal(doc, '• exe文件能否正常启动')
add_normal(doc, '• 串口枚举功能是否正常')
add_normal(doc, '• 500000 bps波特率选项是否存在')
add_normal(doc, '• 切换到"飞控状态"页面后3D模型和姿态仪表是否显示')

# 5 总结与展望
add_heading1(doc, '5 总结与展望')
add_note(doc, '【请在此处插入分页符】')
add_heading2(doc, '5.1 工作成果总结')
add_normal(doc, '本次课程设计完成了小四轴无人机地面站软件的开发工作，实现了以下主要成果：')
add_normal(doc, '（1）通信协议实现')
add_normal(doc, '完成了匿名科创V7.15通信协议的完整解析模块开发。协议解析采用状态机设计，能够正确处理帧头识别、目标地址判断、数据长度解析、校验计算等完整流程。支持包括惯性传感器数据（0x01）、姿态数据（0x03）、GPS数据（0x30）、电压电流数据（0x0D）等十余种帧类型的解析。')
add_normal(doc, '（2）波形显示模块')
add_normal(doc, '实现了基于Canvas的多通道实时波形绘制功能。支持横滚角、俯仰角、偏航角、三轴加速度、三轴角速度、三轴磁力计，气压高度，温度以及传感器状态等多种飞行参数的波形显示。采用200点滚动缓冲区设计，支持多参数同图显示，通过颜色和图例进行区分。提供了参数选择、波形暂停、数据清空等辅助功能。')
add_normal(doc, '（3）三维姿态显示模块')
add_normal(doc, '基于Three.js图形库实现了无人机姿态的三维可视化功能。构建了包含机身、机臂、电机座、螺旋桨、LED指示灯等部件的简化三维模型。实现了姿态角的实时更新，螺旋桨旋转动画，以及相机视角的合理设置。模型采用1.5倍缩放，增强视觉辨识度。')
add_normal(doc, '（4）姿态仪表模块')
add_normal(doc, '设计了飞机驾驶舱风格的人工地平仪。采用Canvas 2D绘图技术，实现了天空/地面渐变背景、俯仰角分界线移动、横滚角外圈刻度旋转、中心十字线、机头指示器等视觉元素。解决了大角度俯仰时的黑色背景露出问题，提供了专业的仪表视觉体验。')
add_normal(doc, '（5）参数读写与保存模块')
add_normal(doc, '实现了完整的飞控参数管理功能。支持0-166号参数的读取，采用折叠分组设计便于查找；支持11-64号PID参数的写入，每条参数间隔50毫秒发送确保稳定。实现了双模式保存功能：全部保存生成包含所有参数的JSON文件，勾选保存仅保存用户选择的参数项。参数加载功能支持从JSON文件回填参数值至界面。')
add_normal(doc, '（6）数据监控模块')
add_normal(doc, '开发了串口收发数据的实时监控功能。支持HEX格式原始数据和时间戳显示，具备解析数据的可读化展示，以及统计信息（收发字节数、帧数、错误数）的实时更新。')
add_normal(doc, '（7）桌面应用打包')
add_normal(doc, '完成基于Electron框架的桌面应用打包，生成了可在Windows系统独立运行的exe文件。支持Web浏览器和桌面应用双模式运行。')
add_heading2(doc, '5.2 存在的不足与改进方向')
add_normal(doc, '尽管本次课程设计完成了地面站软件开发的主要功能，但仍存在以下不足之处：')
add_normal(doc, '（1）参数保存机制需进一步优化')
add_normal(doc, '当前参数保存功能已将参数值写入JSON文件并触发下载，但飞控实际接收到保存指令后是否正确固化到Flash存储器中，还需要实际飞行测试验证。在后续工作中需要完善保存状态的确认机制。')
add_normal(doc, '（2）GPS数据解析未完成')
add_normal(doc, '协议中定义了GPS传感器信息帧（0x30）的解析逻辑，但在实际界面中尚未展示GPS定位信息。后续可增加地图显示功能，将GPS数据可视化。')
add_normal(doc, '（3）界面美工有待提升')
add_normal(doc, '当前界面采用较为朴素的设计风格，色彩搭配和布局排版较为简单。后续可参考专业地面站软件（如QGroundControl）的界面设计，提升视觉效果和用户体验。')
add_normal(doc, '（4）数据记录功能缺失')
add_normal(doc, '目前软件仅支持实时显示，缺少数据存储和回放功能。后续可增加数据记录功能，将飞行数据保存为文件，便于事后分析和调试。')
add_normal(doc, '（5）多语言支持未实现')
add_normal(doc, '界面目前仅支持中文显示，对于国际用户不够友好。后续可增加中英文切换功能。')
add_heading2(doc, '5.3 课程设计收获与体会')
add_normal(doc, '通过本次课程设计的实践，本人在以下几个方面获得了较为深入的锻炼和提升：')
add_normal(doc, '（1）串口通信协议开发经验')
add_normal(doc, '从最初对通信协议一知半解，到能够独立分析协议文档并实现完整的帧解析模块，这一过程让我深刻理解了嵌入式系统中数据通信的基本原理。状态机的设计思想在协议解析中得到了很好的应用体现。')
add_normal(doc, '（2）前端图形开发能力')
add_normal(doc, '通过波形显示和姿态仪表的开发，学习了Canvas 2D绘图的基本技巧，包括路径绘制、渐变填充、坐标变换等。三维姿态显示模块则让我入门了Three.js这一强大的Web 3D图形库。')
add_normal(doc, '（3）工程问题排查能力')
add_normal(doc, '在开发过程中遇到了诸多问题，如协议版本不匹配、Web模式下数据不显示、容器尺寸为零等。这些问题的排查和解决过程锻炼了工程调试能力，学会了如何从现象出发逐步定位问题根源。')
add_normal(doc, '（4）团队协作意识')
add_normal(doc, '作为三人小组的一员，在完成自身任务的同时也需要与组员保持沟通，了解其他模块的设计思路和数据接口。这种协作模式为未来的工程项目开发积累了经验。')
add_normal(doc, '（5）文档撰写能力')
add_normal(doc, '课程设计报告的撰写过程让我认识到工程技术文档与日常写作的区别。报告需要做到描述准确、逻辑清晰、图文并茂，这对表达能力和条理性都是一种锻炼。')
add_normal(doc, '本次课程设计虽然已完成基本任务要求，但在功能完整性和代码质量方面仍有提升空间。后续将继续优化代码结构，完善功能细节，争取将地面站软件打造成为一个功能完备、稳定可靠的工具。')

# 参考文献
add_heading1(doc, '参考文献')
add_normal(doc, '[1]  毛峡，丁玉宽．图像的情感特征分析及其和谐感评价[J]．电子学报，2001，29(12A)：1923-1927．')
add_normal(doc, '[2]  匿名科创．匿名通信协议 V7.15[Z]．2021.05.28．')
add_normal(doc, '[3]  Electron Documentation[EB/OL]．https://www.electronjs.org/docs，2024．')

# 附录A
add_heading1(doc, '附录A 关键代码')
add_heading2(doc, 'A.1 协议解析状态机核心代码')
add_code(doc, '''// protocol.js 中的字节解析逻辑
parseByte(byte) {
    switch (this.rxState) {
        case 0:  // 等待帧头第一字节
            if (byte === this.HEADER) {
                this.rxBuffer[0] = byte;
                this.rxState = 1;
            }
            break;
        case 1:  // 等待目标地址
            this.rxBuffer[1] = byte;
            this.rxState = 2;
            break;
        case 2:  // 等待功能码
            if (byte < 0xF1) {
                this.rxBuffer[2] = byte;
                this.rxState = 3;
            } else {
                this.rxState = 0;
            }
            break;
        case 3:  // 等待数据长度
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
        case 4:  // 接收数据段
            this.dataCount++;
            this.rxBuffer[4 + this.dataCount - 1] = byte;
            if (this.dataCount >= this.dataLength) {
                this.rxState = 5;
            }
            break;
        case 5:  // 接收SC校验
            this.rxBuffer[4 + this.dataLength] = byte;
            this.rxState = 6;
            break;
        case 6:  // 接收AC校验并解析
            this.rxBuffer[5 + this.dataLength] = byte;
            this.validateAndParse();
            this.rxState = 0;
            break;
    }
}''')
add_heading2(doc, 'A.2 双校验计算与帧解析代码')
add_code(doc, '''validateAndParse() {
    const frameLength = 6 + this.dataLength;
    let sumCheck = 0;
    let addCheck = 0;
    for (let i = 0; i < frameLength - 2; i++) {
        sumCheck += this.rxBuffer[i];
        addCheck += sumCheck;
    }
    sumCheck &= 0xFF;
    addCheck &= 0xFF;
    if (sumCheck !== this.rxBuffer[frameLength - 2] ||
        addCheck !== this.rxBuffer[frameLength - 1]) {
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
    if (window.groundStation) {
        window.groundStation.frameCount++;
        window.groundStation.updateMonitorStats();
    }
    if (dAddr === this.ADDR_PC) {
        this.parseUplinkFrame(funcCode);
    }
}''')
add_heading2(doc, 'A.3 波形显示关键代码')
add_normal(doc, '波形数据添加函数：')
add_code(doc, '''addWaveformData(type, value) {
    if (this.waveformConfig.waveformData[type]) {
        this.waveformConfig.waveformData[type].push(value);
        if (this.waveformConfig.waveformData[type].length >
            this.waveformConfig.waveformMaxPoints) {
            this.waveformConfig.waveformData[type].shift();
        }
    }
}''')
add_normal(doc, '波形绘制函数：')
add_code(doc, '''drawWaveforms() {
    const ctx = this.waveformConfig.waveformContext;
    const canvas = this.waveformConfig.waveformCanvas;
    if (!ctx || !canvas) return;
    const width = canvas.width;
    const height = canvas.height;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
        const y = (height / 4) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
    }
    for (let i = 0; i <= 10; i++) {
        const x = (width / 10) * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
    }
    this.waveformConfig.selectedWaveforms.forEach((waveform) => {
        const data = this.waveformConfig.waveformData[waveform.type];
        if (data && data.length >= 2) {
            this.drawSingleWaveform(ctx, width, height, data,
                waveform.color, waveform.label);
        }
    });
}''')
add_heading2(doc, 'A.4 PID参数读写关键代码')
add_normal(doc, '批量读取所有参数：')
add_code(doc, '''readAllParams() {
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
}''')
add_heading2(doc, 'A.5 参数保存与加载关键代码')
add_normal(doc, '全部保存功能：')
add_code(doc, '''saveParamsToFile() {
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
    a.download = `飞控参数_${new Date().toLocaleDateString().replace(/\\//g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    this.log('参数已保存到文件', 'success');
}''')
add_heading2(doc, 'A.6 姿态仪表绘制核心代码')
add_code(doc, '''// attitude-indicator.js 中的姿态更新
setAttitude(roll, pitch, yaw) {
    this.roll = roll;
    this.pitch = pitch;
    this.yaw = yaw;
    this.draw();
}

draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) / 2 - 10;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.roll * Math.PI / 180);
    const pitchOffset = this.pitch * 2;
    const drawSize = radius * 3;
    const skyGradient = ctx.createLinearGradient(0, -drawSize + pitchOffset, 0, drawSize + pitchOffset);
    skyGradient.addColorStop(0, '#1e3a5f');
    skyGradient.addColorStop(0.5, '#3b82f6');
    skyGradient.addColorStop(0.5, '#8b5a2b');
    skyGradient.addColorStop(1, '#654321');
    ctx.fillStyle = skyGradient;
    ctx.fillRect(-drawSize, -drawSize + pitchOffset, drawSize * 2, drawSize * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-radius, pitchOffset);
    ctx.lineTo(radius, pitchOffset);
    ctx.stroke();
}''')

# 保存文档
doc.save(r'C:\Users\杨明瑞\Desktop\地面站 - 副本\课设报告_最终版.docx')
print('文档已生成：课设报告_最终版.docx')
print('格式要求：页边距上30mm下25mm左30mm右20mm，1.5倍行距')
print('字体要求：章标题三号黑体加粗、节标题小四号黑体加粗、正文小四号宋体')
