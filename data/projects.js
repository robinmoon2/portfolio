// =====================================================================
// Project data, shared by index.html, projects.html and project.html.
// To add a project: copy one object, give it a unique `slug`, fill the fields.
// Fields marked "TODO" are placeholders to replace with your own text.
// =====================================================================
window.PROJECTS = [
  {
    slug: 'self-balancing-robot',
    title: 'Self-Balancing Robot',
    summary: 'A two-wheeled robot that keeps itself upright using a PID control loop.',
    image: 'images/work_in_progress.jpg',
    tags: ['C++', 'KiCad', 'Fusion 360', 'PID'],
    status: 'Completed',
    github: 'https://github.com/robinmoon2/Self-balancing-bot',
    featured: true,
    overview:
      'TODO: Describe the goal of the project. Example: designing a basic robot from scratch to learn how a ' +
      'closed control loop (PID) can stabilise an inherently unstable system.',
    highlights: [
      'Basic robot design: mechanical frame modelled in Fusion 360',
      'Custom electronics designed in KiCad',
      'PID control loop implemented in C++',
      'TODO: add sensors, motors, microcontroller used…',
    ],
    learned:
      'TODO: What did you learn? E.g. tuning PID gains, sensor fusion with an IMU, power management.',
    gallery: [],
  },
  {
    slug: 'split-keyboard',
    title: 'Split Keyboard',
    summary: 'A custom split ergonomic keyboard: PCB, case and ZMK firmware designed from scratch.',
    image: 'images/work_in_progress.jpg',
    tags: ['ZMK', 'Ergogen', 'KiCad', 'Hardware'],
    status: 'In progress',
    github: 'https://github.com/robinmoon2/zmk-config-hood',
    featured: true,
    overview:
      'TODO: Describe why you built your own keyboard and what makes it special (layout, wireless, ergonomics…).',
    highlights: [
      'Hardware and PCB design',
      'Layout generated with Ergogen, routed in KiCad',
      'ZMK firmware configuration with custom keymap',
      'A useful, fully customised everyday tool',
    ],
    learned: 'TODO: What did you learn? E.g. PCB fabrication, Bluetooth firmware, soldering.',
    gallery: [],
  },
  {
    slug: 'iot-project',
    title: 'IoT Network',
    summary: 'A network of microcontrollers communicating over LoRa, with an ESP web server.',
    image: 'images/work_in_progress.jpg',
    tags: ['C++', 'PlatformIO', 'LoRa', 'ESP32'],
    status: 'In development',
    github: 'https://github.com/robinmoon2/IoT-project/tree/main',
    featured: true,
    overview: 'TODO: Describe the purpose of the network and what data it collects or controls.',
    highlights: [
      'ESP web server to monitor the nodes',
      'Long-range communication with LoRa',
      'Network of microcontrollers built with PlatformIO',
    ],
    learned: 'TODO: What did you learn? E.g. radio protocols, low-power design, embedded web servers.',
    gallery: [],
  },
  {
    slug: 'portfolio',
    title: 'Dev Portfolio',
    summary: 'This website: a customisable static portfolio, containerised and deployed with Docker.',
    image: 'images/projet_portfolio.png',
    tags: ['HTML', 'CSS', 'JavaScript', 'Docker'],
    status: 'Live',
    github: 'https://github.com/robinmoon2/portfolio',
    featured: false,
    overview:
      'A lightweight, framework-free portfolio. Projects are described in a single data file and rendered ' +
      'into a home page, a project list and one detail page per project.',
    highlights: [
      'Plain HTML, CSS and JavaScript: no build step',
      'Résumé viewer built with PDF.js',
      'Served by nginx in a Docker container',
      'GitHub Actions pipeline publishing the image to GHCR',
    ],
    learned: 'Static site architecture, containerisation and CI/CD with GitHub Actions.',
    gallery: [],
  },
];
