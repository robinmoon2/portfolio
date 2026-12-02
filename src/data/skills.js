// =====================================================================
// Skills catalogue, shared by projects.html and project.html.
// This is the ONLY list of skills a project may use in its `tags`.
// A tag in data/projects.js that is not written here exactly (same
// spelling and case) is not shown, and the browser console warns about it.
//
// To add a skill: put it in the right category below, then use that exact
// name in a project's `tags`. Categories and skills appear in the filters
// in the order written here; a category with no project in it stays hidden.
// =====================================================================
window.SKILL_CATEGORIES = [
  {
    id: 'languages',
    label: 'Programming languages',
    icon: 'fa-code',
    skills: ['C', 'C++', 'Python', 'MATLAB'],
  },
  {
    id: 'frameworks',
    label: 'Frameworks & libraries',
    icon: 'fa-layer-group',
    skills: ['ROS 2', 'OpenCV', 'PlatformIO', 'ZMK'],
  },
  {
    id: 'software',
    label: 'Software & tools',
    icon: 'fa-screwdriver-wrench',
    skills: ['Fusion 360', 'SOLIDWORKS', 'KiCad', 'Ergogen', 'Simulink', 'Simscape', 'Gazebo', 'Docker', 'Git', 'Linux'],
  },
  {
    id: 'hardware',
    label: 'Hardware & electronics',
    icon: 'fa-microchip',
    skills: ['ESP32', 'STM32', 'Raspberry Pi', 'PCB design', 'LoRa', 'IMU', 'LiDAR', 'Firmware'],
  },
  {
    id: 'control',
    label: 'Control & robotics',
    icon: 'fa-robot',
    skills: [
      'Control systems', 'PID', 'LQR', 'Kalman filter', 'System modelling',
      'Kinematics', 'Path planning', 'Manipulation', 'Computer vision',
      'SLAM', 'Signal processing', 'Real-time systems',
    ],
  },
  {
    id: 'design',
    label: 'Design & manufacturing',
    icon: 'fa-cube',
    skills: ['Mechanical design', '3D printing', 'Rapid prototyping'],
  },
];
