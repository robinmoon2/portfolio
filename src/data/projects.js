// =====================================================================
// Project data, shared by index.html, projects.html and project.html.
// `tags` may only use skills listed in data/skills.js (exact spelling).
// To add a project: copy one object, give it a unique `slug`, fill the fields.
// Then add its page to sitemap.xml so Google finds it.
// Fields marked "TODO" are placeholders to replace with your own text.
// =====================================================================
window.PROJECTS = [
  {
    slug: 'ball-balancing-robot',
    title: 'Ball Balancing Robot',
    summary: 'A robot that balances a ball on its head using a PID or LQR control loop.',
    image: 'images/work_in_progress.webp',
    tags: ['Python', 'Raspberry Pi', 'Fusion 360', 'Mechanical design', '3D printing', 'Control systems', 'PID', 'LQR', 'Kalman filter', 'Kinematics', 'Computer vision'],
    status: 'V1 completed, V2 in progress',
    github: 'https://github.com/robinmoon2/ball-balancing-robot',
    featured: true,
    overview: 
    'The goal of this project is to design and control a 3 RRS robot that can balanced a ball using digital image processing with a kalman filter over a plate.The robot is design in Fusion 360, 3D printed and assembled with a Raspberry Pi 4 and a camera. The control loop is implemented in Python using a PID or LQR controller (in progress).', 
    highlights: [
      '3D modeling and mechanical design in Fusion 360',
      'Digital image processing with a Kalman filter to estimate the ball position',
      'Control loop implemented in Python using a PID or LQR controller',
    ],
    learned: 'I learned about Kinematic optimisation, control systems, digital image processing and Kalman filters, LQR control',
    gallery: [],
  },
  {
    slug: 'Mobile-robot-industry',
    title: 'Mobile Robot for Industrial Applications',
    summary: 'Course project: A mobile robot with arm manipulator to simulate mobile operations in industrial applications',
    image: 'images/industrial_mobile_robot/adeept_robot_wide.webp',
    tags: ['Python', 'Raspberry Pi', 'IMU', 'PID', 'Kinematics', 'Path planning', 'Manipulation', 'Computer vision'],
    status: 'Finished',
    github: 'https://github.com/robinmoon2/mechatronics_project/tree/aruco_gps',
    featured: true,
    overview: 'The goals was to build a mobile robot with an arm manipulator that can navigate and grab objects in a simulated industrial environment.' +
    'The Adeept robot is controlled by a raspberry Pi 4, a camera is placed above that scan the environment and detect the objects with ArUco markers. The robot can then navigate to the object and grab it with the arm manipulator. The control loop is implemented in Python using a PID ',
    highlights: [
      'Kinematic modelling and optimisation of the mobile robot and arm manipulator',
      'Digital image processing with ArUco markers to detect objects and estimate their position',
      'Path planning and control loop implemented with IMU and odometry feedback',
    ],
    learned: 'I learned about Kinematic optimisation, visual servoing, path planning and control systems using odometry and IMU feedback.',
    gallery: ['images/industrial_mobile_robot/adeept_robot.jpg','images/industrial_mobile_robot/robot_architecture.png','images/industrial_mobile_robot/stack_aruco.png','images/industrial_mobile_robot/aruco_vision.png'],
  },
  {
    slug: 'self-balancing-robot',
    title: 'Self-Balancing Robot',
    summary: 'A two-wheeled robot that keeps itself upright using a PID control loop.',
    image: 'images/self-balancing-robot/robot_2.png',
    tags: ['C++', 'Fusion 360', 'KiCad', 'PCB design', 'IMU', 'Control systems', 'PID'],
    status: 'Completed',
    github: 'https://github.com/robinmoon2/Self-balancing-bot',
    featured: true,
    overview:
      'Design and build of a chassis and of a PCB to build a robot that need to stabilizze itself on 2 wheels using a 6 DoF IMU' +
      'closed control loop PID can stabilise an inherently unstable system.',
    highlights: [
      'Basic robot design: mechanical frame modelled in Fusion 360',
      'Custom electronics designed in KiCad',
      'PID control loop implemented in C++',
      'TODO: add sensors, motors, microcontroller used…',
    ],
    learned:
      'TODO: What did you learn? E.g. tuning PID gains, sensor fusion with an IMU, power management.',
    gallery: ["images/self-balancing-robot/robot.jpg", "images/self-balancing-robot/PCB.jpg"],
  },
  {
    slug: 'split-keyboard',
    title: 'Split Keyboard',
    summary: 'A custom split ergonomic keyboard: PCB, case and ZMK firmware designed from scratch.',
    image: 'images/work_in_progress.webp',
    tags: ['ZMK', 'Ergogen', 'KiCad', 'PCB design', 'Firmware'],
    status: 'In progress',
    github: 'https://github.com/robinmoon2/zmk-config-hood',
    featured: true,
    overview:
      'Interested into building a split keyboard, I used the tools ergogen and KiCad to design the hardware and PCB. I then configured the ZMK firmware to implement a custom keymap and layout. The keyboard is now fully functional, automatically connect the Bluetooth and each one has a battery.',
    highlights: [
      'Hardware and PCB design',
      'Layout generated with Ergogen, routed in KiCad',
      'ZMK firmware configuration with custom keymap',
    ],
    learned: 'I learned a lot about hardware design with PCB implementation and ZMK firmware configuration.',
    gallery: [],
  },
  {
    slug: 'iot-project',
    title: 'IoT Network',
    summary: 'A network of microcontrollers communicating over LoRa, with an ESP web server.',
    image: 'images/iot-project/heltec.webp',
    tags: ['C++', 'PlatformIO', 'ESP32', 'LoRa', 'Firmware', 'Real-time systems'],
    status: 'Finished',
    github: 'https://github.com/robinmoon2/IoT-project/tree/main',
    featured: true,
    overview: 'IOT school project: network of microcontrollers communicating over LoRa different sensors data to a webserver running on an ESP32. The webserver displays the data in a dashboard and allows to control the nodes.',
    highlights: [
      'ESP web server to monitor the nodes',
      'Long-range communication with LoRa',
      'Network of microcontrollers built with PlatformIO',
      'Rebuilding C++ sensor library to work with PlatformIO',
    ],
    learned: 'I learned about radio protocols, low-power design, and embedded web servers.',
    gallery: ['images/iot-project/dataflow.webp', 'images/iot-project/webserver.webp'],
  },
  {
    slug: 'Adaptable-speed-control-system',
    title: 'Adaptable Speed Control System',
    summary: 'Simulation of a system that calculate speed of the car and adapt according to front obstacles and limit speed.',
    image: 'images/work_in_progress.webp', // TODO: add a real picture
    tags: ['MATLAB', 'Simulink', 'Simscape', 'Control systems', 'System modelling'],
    status: 'Finished',
    github: '', // no public repository
    featured: true,
    overview: 'A simulation of an adaptable speed control system for a vehicle, using MATLAB and Simscape. The system calculates the optimal speed based on front obstacle detection and implements speed limits.',
    highlights: [
      'System modeling and simulation in MATLAB and Simscape',
      'Control system design and tuning for adaptable speed control',
      'Sensor feedback integration',
    ],
    learned: 'I learned about system modeling, control system design, and simulation techniques in MATLAB and Simscape.',
    gallery: [],
  },
];

