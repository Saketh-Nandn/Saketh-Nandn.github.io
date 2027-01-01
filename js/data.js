/* =====================================================================
   PORTFOLIO_DATA — everything you'd want to edit lives here.
   ---------------------------------------------------------------------
   • Text, links, images, certificates, projects, skills.
   • Everything Korosuke says (tour scripts, bridges, gags, chat answers).
   Items marked  // TODO(saketh)  are placeholders waiting for real info.
   Korosuke splits long lines at sentence ends and commas, so write
   naturally — short sentences sound best when spoken.
   ===================================================================== */

export const PORTFOLIO_DATA = {

  /* ---------------- PROFILE ---------------- */
  profile: {
    formKey: '96a0bdac-a0b4-4354-9523-339c1ba98f92',   // Web3Forms access key: public by design, emails go to Saketh
    name: 'Saketh Nandan Reddy Karla',
    firstName: 'Saketh',
    alias: 'Kiteretsu',
    role: 'Software Engineer',
    focus: ['Backend & Full-Stack', 'Cloud', 'AI / ML'],
    tagline: 'I learn any stack fast — and ship with it.',
    bio: "4 years building backend services, cloud automation and full-stack features for banking clients — after starting out on defense radios and robots. Java, Spring Boot, Kafka, Python and GCP are home turf, but my real skill is picking up whatever the problem needs.",
    location: 'Dayton, OH · USA',
    status: 'Software Engineer @ SDH Systems', // shown in the hero status pill
    email: 'karla.sakethnandan@gmail.com',
    phone: '+1 (937) 414-0509',
    phoneHref: 'tel:+19374140509',
    linkedin: 'https://www.linkedin.com/in/sakethnandan',
    github: 'https://github.com/Saketh-Nandn',
    photo: 'assets/img/profile.jpg',
    resume: 'files/resume.pdf',
    cv: 'files/cv.pdf',
  },

  stats: [
    { value: '10+', label: 'YEARS CODING' },
    { value: '4', label: 'YEARS PROFESSIONAL' },
    { value: '150', label: 'ENGINEERS TRAINED' },
    { value: 'M.S.', label: 'COMPUTER SCIENCE' },
  ],

  /* ---------------- ORIGIN → NOW (journey strip in About) ---------------- */
  journey: [
    { year: '2015', title: 'First code', text: 'Diploma in Computer Programming. Built the college website and first apps — and got hooked on how systems work.' },
    { year: '2017', title: 'IoT & hackathons', text: 'Automatic irrigation system at Srujana Techfest (district level), Spoorthi national symposium expo, and more competitions.' },
    { year: '2018', title: 'Defense project', text: 'ECIL — built software for a Software-Defined Radio system. Secure real-time voice over sockets between embedded boards.' },
    { year: '2019', title: 'Rescue robot', text: 'Rapid Rescue robot for e-Yantra (IIT Bombay) — national finalist.' },
    { year: '2020', title: 'Pandemic → cloud', text: 'Used lockdown to go deep on Google Cloud: 30 Days of Google Cloud and skill badges across cloud engineering, data and ML.' },
    { year: '2021', title: 'Placed on campus', text: 'Campus placement in third year, Code Innovation Series excellence award, and a Python/Django internship at Suven.' },
    { year: '2022', title: 'Virtusa · Citibank', text: 'Full-stack on Citibank: Java, Spring Boot, Kafka microservices, React, AWS.' },
    { year: '2023', title: 'Instructor', text: 'Trained ~150 incoming engineers on coding practice and code of conduct.' },
    { year: '2023', title: 'Lloyds Bank', text: 'AI automation in Python & Azure, then the finance department: Airflow pipelines, DevOps CI/CD, data into GCP and Oracle.' },
    { year: '2025', title: 'USA · M.S.', text: 'Master’s in Computer Science at the University of Dayton — AI, ML and deep learning projects.' },
    { year: '2026', title: 'SDH Systems', text: 'Full-stack software engineer — Java, Spring Boot and React.', now: true },
  ],

  /* ---------------- EXPERIENCE ---------------- */
  experience: [
    {
      id: 'sdh',
      role: 'Software Engineer',
      company: 'SDH Systems LLC',
      location: 'USA',
      dates: 'Aug 2026 — Present',
      current: true,
      summary: 'Full-stack features end to end — Java & Spring Boot services and APIs powering React front ends.',
      chips: ['Java', 'Spring Boot', 'React', 'REST APIs', 'JUnit', 'Jest', 'Postman'],
      bullets: [
        'Design, build and maintain backend services in Java and Spring Boot, with RESTful APIs that serve React front-end applications.',
        'Develop and integrate full-stack features, from API design to user-facing React components.',
        'Write unit and integration tests with JUnit and Jest, and validate APIs with Postman before release.',
        'Take part in code reviews and Agile sprints, from planning through delivery of production-ready features.',
        'Debug and fix issues across the whole application stack.',
      ],
    },
    {
      id: 'virtusa',
      role: 'Software Engineer',
      company: 'Virtusa Corporation',
      location: 'Hyderabad, India',
      dates: 'Jun 2022 — Dec 2024',
      summary: 'Four chapters in 2.5 years — Citibank full-stack, trainer for 150 engineers, Lloyds AI automation, and Lloyds finance data & DevOps.',
      chips: ['Java', 'Spring Boot', 'Kafka', 'Microservices', 'React', 'Angular', 'Python', 'GCP', 'AWS', 'Azure', 'Airflow', 'Jenkins', 'Harness'],
      chapters: [
        { label: 'Citibank · Full-stack', bullets: [
          'Built back-end services with Java, Spring Boot, microservices and Apache Kafka for event-driven communication, with AWS in the stack.',
          'Designed and implemented RESTful APIs connecting front ends to back-end services — with a main focus on the backend.',
          'Built responsive UI components in React and Angular, and designed database schemas and optimized queries.',
          'Worked with UI/UX, QA and DevOps teams to ship production-ready features.',
        ] },
        { label: 'Instructor · 150 engineers', bullets: [
          'Technical instructor for around 150 incoming Virtusa engineers.',
          'Trained them on coding best practices, core software engineering concepts and code of conduct.',
        ] },
        { label: 'Lloyds · AI automation', bullets: [
          'Worked on an automated AI project for Lloyds Bank using Python and Azure.', // TODO(saketh): one line on what it automated + main Azure services
        ] },
        { label: 'Lloyds Finance · Data & DevOps', bullets: [
          'Built data pipelines for Lloyds Bank’s finance department, moving data into Google Cloud Platform and Oracle.',
          'Automated workflows and DAGs with Cloud Composer (Apache Airflow) and GCP Workflows.',
          'Designed and maintained CI/CD pipelines in Jenkins and Harness for build, test and deployment on GCP.',
          'Built event-driven automation with Eventarc, Cloud Scheduler and Cloud Tasks; supported services on Cloud Run and Cloud Functions.',
        ] },
      ],
    },
    {
      id: 'virtusa-intern',
      role: 'Software Engineer Intern',
      company: 'Virtusa Corporation',
      location: 'Hyderabad, India',
      dates: 'Jan 2022 — Mar 2022',
      summary: 'Joined the Citibank project — Spring Boot APIs and React/Angular pages. Turned into a full-time offer.',
      chips: ['Java', 'Spring Boot', 'React', 'Angular', 'Bootstrap'],
      bullets: [
        'Built and enhanced RESTful endpoints in Spring Boot connecting front-end pages to back-end services.',
        'Developed responsive UI pages in React, Angular and Bootstrap consuming those APIs.',
        'Tested API flows end to end so front end and back end worked together correctly.',
      ],
    },
    {
      id: 'suven',
      role: 'Developer Intern',
      company: 'Suven Consultants & Technology',
      location: 'India · Remote',
      dates: 'Apr 2021 — May 2021',
      summary: 'Python & Django back ends for e-commerce, blogging and e-learning apps.',
      chips: ['Python', 'Django', 'REST APIs', 'SQL'],
      bullets: [
        'Developed back-end logic, database models and RESTful APIs for e-commerce, blogging and e-learning web apps.',
        'Designed relational data models; handled CRUD, authentication and front-end integration following MVC.',
      ],
    },
    {
      id: 'ecil',
      role: 'Developer Intern · Defense',
      company: 'Electronics Corporation of India (ECIL)',
      location: 'Hyderabad, India',
      dates: 'Jun 2018 — Nov 2018',
      badge: 'DEFENSE PROJECT',
      summary: 'Built software for a Software-Defined Radio system for defense communication.',
      chips: ['Java', 'C', 'TCP/UDP', 'Multithreading', 'Encryption', 'Embedded'],
      bullets: [
        'Built socket-based communication in Java (TCP/UDP) for real-time audio between embedded boards and SDR units.',
        'Wrote multithreaded socket servers and clients handling many device connections at once.',
        'Encrypted audio and control messages between devices.',
        'Created Java tools to configure radio units and monitor connection health; worked in C on the embedded side with hardware engineers.',
      ],
    },
  ],

  /* ---------------- SKILLS (network clusters) ----------------
     icon = file name in assets/icons (no .svg) or null for a text badge.
     where = shown when a visitor clicks the skill. */
  skills: [
    { id: 'lang', name: 'Languages', items: [
      { name: 'Java', icon: 'openjdk', where: 'SDH Systems · Citibank · ECIL · Oracle certified', say: 'Java is his home turf. He\'s used it for backend services at SDH Systems, Citibank\'s microservices at Virtusa, and secure socket servers at ECIL. He\'s even Oracle certified in it.' },
      { name: 'Python', icon: 'python', where: 'Lloyds AI automation · Suven · M.S. AI/ML projects', say: 'He\'s used Python on the Lloyds AI automation project, during his Suven internship, and for all his AI and ML projects in his Master\'s.' },
      { name: 'Go', icon: 'go', where: 'Personal projects', say: 'He\'s picked up Go for his personal projects.' },
      { name: 'C', icon: 'c', where: 'ECIL embedded side · robotics', say: 'He\'s used C on the embedded side at ECIL and in his robotics builds.' },
      { name: 'C++', icon: 'cplusplus', where: 'Robotics & competitive coding', say: 'He\'s used C++ in robotics and for competitive coding.' },
      { name: 'TypeScript', icon: 'typescript', where: 'Front-end work', say: 'He uses TypeScript in his front-end work.' },
      { name: 'SQL', icon: null, where: 'Citibank schemas · Lloyds data pipelines', say: 'He\'s used SQL to design schemas on the Citibank project and in the Lloyds data pipelines.' },
    ] },
    { id: 'backend', name: 'Backend', items: [
      { name: 'Spring Boot', icon: 'springboot', where: 'SDH Systems · Citibank · Virtusa internship', say: 'He\'s used Spring Boot at SDH Systems right now, on the Citibank project, and back in his Virtusa internship.' },
      { name: 'Microservices', icon: null, where: 'Citibank', say: 'He\'s built microservices on the Citibank project at Virtusa.' },
      { name: 'REST APIs', icon: null, where: 'SDH Systems · Citibank · Suven', say: 'He\'s built REST APIs at SDH Systems, on the Citibank project, and during his Suven internship.' },
      { name: 'GraphQL', icon: 'graphql', where: 'API work', say: 'He\'s used GraphQL in his API work.' },
      { name: 'Node.js', icon: 'nodedotjs', where: 'API & tooling work', say: 'He\'s used Node.js for APIs and tooling.' },
      { name: 'Django', icon: 'django', where: 'Suven internship', say: 'He built Django back ends during his Suven internship.' },
    ] },
    { id: 'frontend', name: 'Frontend', items: [
      { name: 'React', icon: 'react', where: 'SDH Systems · Citibank', say: 'He\'s used React at SDH Systems and on the Citibank project.' },
      { name: 'Angular', icon: 'angular', where: 'Citibank · Virtusa internship', say: 'He\'s used Angular on the Citibank project and in his Virtusa internship.' },
      { name: 'JavaScript', icon: 'javascript', where: 'Everywhere on the web side', say: 'JavaScript? He\'s used it all over the web side of his work.' },
      { name: 'HTML5', icon: 'html5', where: 'Since the 2015 college website', say: 'He\'s been writing HTML since he built his college website back in 2015.' },
      { name: 'CSS', icon: 'css', where: 'Since the 2015 college website', say: 'He\'s been styling with CSS since his college website back in 2015.' },
    ] },
    { id: 'data', name: 'Data & Messaging', items: [
      { name: 'Apache Kafka', icon: 'apachekafka', where: 'Citibank event-driven microservices', say: 'He\'s used Kafka for event-driven microservices on the Citibank project.' },
      { name: 'Oracle', icon: null, where: 'Lloyds finance pipelines · Citibank', say: 'He\'s used Oracle databases in the Lloyds finance pipelines and on the Citibank project.' },
      { name: 'PostgreSQL', icon: 'postgresql', where: 'Application databases', say: 'He\'s used PostgreSQL for application databases.' },
      { name: 'MySQL', icon: 'mysql', where: 'Application databases', say: 'He\'s used MySQL for application databases.' },
      { name: 'MongoDB', icon: 'mongodb', where: 'Application databases', say: 'He\'s used MongoDB for application databases.' },
      { name: 'Airflow', icon: 'apacheairflow', where: 'Lloyds finance — Cloud Composer DAGs', say: 'He\'s used Airflow for the Lloyds finance department, running pipelines as Cloud Composer DAGs.' },
    ] },
    { id: 'cloud', name: 'Cloud & DevOps', items: [
      { name: 'GCP', icon: 'googlecloud', where: 'Lloyds finance · 30 Days of Google Cloud · skill badges', say: 'He\'s used Google Cloud for the Lloyds finance pipelines, and he earned his GCP skill badges in 30 Days of Google Cloud.' },
      { name: 'AWS', icon: null, where: 'Citibank', say: 'He\'s used AWS on the Citibank project.' },
      { name: 'Azure', icon: null, where: 'Lloyds AI automation', say: 'He\'s used Azure on the Lloyds AI automation project.' },
      { name: 'Jenkins', icon: 'jenkins', where: 'Lloyds CI/CD', say: 'He\'s used Jenkins for CI/CD pipelines at Lloyds.' },
      { name: 'Harness', icon: null, where: 'Lloyds CI/CD', say: 'He\'s used Harness for CI/CD pipelines at Lloyds.' },
      { name: 'GitLab CI/CD', icon: 'gitlab', where: 'CI/CD pipelines', say: 'He\'s used GitLab to build CI/CD pipelines.' },
      { name: 'Docker', icon: 'docker', where: 'Containerised services', say: 'He\'s used Docker to containerise his services.' },
      { name: 'Kubernetes', icon: 'kubernetes', where: 'Container orchestration', say: 'He\'s used Kubernetes for container orchestration.' },
    ] },
    { id: 'test', name: 'Testing & Security', items: [
      { name: 'JUnit', icon: 'junit5', where: 'SDH Systems', say: 'He writes JUnit tests at SDH Systems.' },
      { name: 'Jest', icon: 'jest', where: 'SDH Systems', say: 'He writes Jest tests at SDH Systems.' },
      { name: 'Postman', icon: 'postman', where: 'SDH Systems API validation', say: 'He uses Postman to validate APIs at SDH Systems.' },
      { name: 'OAuth2 / JWT', icon: 'jsonwebtokens', where: 'Secured APIs', say: 'He\'s used OAuth2 and JWT to secure his APIs.' },
      { name: 'SonarQube', icon: null, where: 'Code quality gates', say: 'He\'s used SonarQube as a code quality gate.' },
    ] },
    { id: 'linux', name: 'Linux & Systems', items: [
      { name: 'Linux / UNIX', icon: 'linux', where: 'Administration, networking, troubleshooting', say: 'He\'s used Linux for administration, networking and troubleshooting.' },
      { name: 'Embedded Linux', icon: null, where: 'ECIL · robotics boards', say: 'He\'s used embedded Linux at ECIL and on his robotics boards.' },
      { name: 'Shell scripting', icon: 'gnubash', where: 'Automation everywhere', say: 'He writes shell scripts to automate pretty much everything.' },
      { name: 'Socket programming', icon: null, where: 'ECIL secure voice over SDR', say: 'He used socket programming at ECIL to send secure voice over the radio system.' },
      { name: 'Git', icon: 'git', where: 'Every project since day one', say: 'He\'s used Git on every project since day one.' },
    ] },
    { id: 'ai', name: 'AI / ML', items: [
      { name: 'PyTorch', icon: 'pytorch', where: 'YOLOv8 detection · M.S. deep learning', say: 'He\'s used PyTorch for his YOLOv8 object detector and his Master\'s deep learning work.' },
      { name: 'OpenCV', icon: 'opencv', where: 'Rapid Rescue robot vision', say: 'He used OpenCV for the Rapid Rescue robot\'s vision.' },
      { name: 'scikit-learn', icon: 'scikitlearn', where: 'Data analytics projects', say: 'He\'s used scikit-learn in his data analytics projects.' },
      { name: 'pandas', icon: 'pandas', where: 'Data analytics projects', say: 'He\'s used pandas in his data analytics projects.' },
      { name: 'NLP', icon: null, where: 'Text summarizer (TextRank, TF-IDF)', say: 'He built a text summarizer with NLP, using TextRank and TF-IDF.' },
    ] },
    { id: 'embedded', name: 'Embedded & Robotics', items: [
      { name: 'Raspberry Pi', icon: 'raspberrypi', where: 'IoT automation suite', say: 'He\'s used a Raspberry Pi in his IoT automation suite.' },
      { name: 'Arduino', icon: 'arduino', where: 'IoT · smart irrigation · robotic arm', say: 'He\'s used Arduino for IoT builds, a smart irrigation system and a robotic arm.' },
      { name: 'ESP32', icon: 'espressif', where: 'IoT builds', say: 'He\'s used the ESP32 in his IoT builds.' },
      { name: 'STM32', icon: 'stmicroelectronics', where: 'Embedded boards', say: 'He\'s worked with STM32 embedded boards.' },
      { name: 'ROS2', icon: 'ros', where: 'Robotics', say: 'He\'s used ROS2 in his robotics work.' },
    ] },
  ],

  /* ---------------- EDUCATION ---------------- */
  education: [
    { level: 'Polytechnic Diploma', field: 'Computer Programming', school: 'Government Institute of Electronics', place: 'Hyderabad, India', dates: '2015 — 2018', note: 'Where it started: first code, the college website, IoT builds and a defense internship.' },
    { level: 'B.Tech', field: 'Computer Science & Engineering', school: 'Guru Nanak Institute of Technology', place: 'Hyderabad, India', dates: '2019 — 2022', note: 'Rapid Rescue robot (national finalist), GCP during the pandemic, campus placement in third year.' },
    { level: 'M.S.', field: 'Computer Science', school: 'University of Dayton', place: 'Dayton, OH', dates: 'Jan 2025 — May 2026', note: 'AI, machine learning and deep learning projects.', badge: 'COMPLETED', main: true }, // TODO(saketh): GPA / key courses / capstone (optional)
  ],

  /* ---------------- PROJECTS ----------------
     category: ai | robotics | data | web   (used by the filter chips) */
  projects: [
    {
      id: 'rescue', featured: true, category: 'robotics', year: '2019–20', say: 'The Rapid Rescue robot! It reads a disaster-zone map with a camera, finds its own path, and it made the national finals at IIT Bombay!', stamp: 'NATIONAL FINALIST',
      title: 'Rapid Rescue Robot',
      result: 'National finalist · e-Yantra Robotics Competition, IIT Bombay (2019–20)',
      summary: 'Autonomous rescue robot that reads an arena map with computer vision, plans paths with DFS and talks to its controller over sockets in real time.',
      stack: ['Python', 'OpenCV', 'Embedded C', 'Sockets'],
      github: 'https://github.com/Saketh-Nandn/eyrc-rapid-rescue-2019-20',
      details: {
        problem: 'Navigate a disaster-zone arena autonomously, find victims and deliver aid — with no human driving.',
        built: 'Vision pipeline to read the arena map, DFS path planning, and a real-time socket link between the planner and the robot’s embedded controller. Built with a team of four.',
        outcome: 'Reached the national finals of e-Yantra, run by IIT Bombay.',
      },
    },
    {
      id: 'yolo', category: 'ai', say: 'An object detector! It looks at a picture and draws boxes around what it finds. About 99.5 percent accurate. Sharper eyes than mine!', stamp: '99.5% mAP',
      title: 'YOLOv8 Object Detection',
      result: '~99.5% mAP@50',
      summary: 'Object detector with Weighted Box Fusion ensembling, served through a Flask API.',
      stack: ['PyTorch', 'YOLOv8', 'Flask'],
      github: 'https://github.com/Saketh-Nandn/yolov8-hammer-detection',
      details: { problem: 'Detect a target object reliably in varied images.', built: 'Trained YOLOv8 models, combined predictions with Weighted Box Fusion and wrapped inference in a Flask service.', outcome: 'About 99.5% mAP@50 on the evaluation set.' },
    },
    {
      id: 'summarizer', category: 'ai', say: 'This one reads a long, long text and gives you just the important part. I wish I had one for my manuals.', stamp: 'WORKS ✓',
      title: 'Automatic Text Summarizer',
      result: 'TextRank + TF-IDF',
      summary: 'Extractive summarization with an NLTK preprocessing pipeline.',
      stack: ['Python', 'NLTK', 'NLP'],
      github: 'https://github.com/Saketh-Nandn/nlp-text-summarizer',
      details: { problem: 'Turn long text into a short, faithful summary.', built: 'NLTK cleaning and tokenizing, then sentence ranking with TextRank and TF-IDF scoring.', outcome: 'Readable extractive summaries of long documents.' },
    },
    {
      id: 'sdr', category: 'robotics', year: '2018', say: 'Secure voice over radio, for a defense project. Encrypted, so nobody can listen in. Not even me!', stamp: 'TOP SECRET-ish',
      title: 'Secure SDR Communication',
      result: 'Defense communication project',
      summary: 'Real-time encrypted voice over sockets between embedded boards and software-defined radios.',
      stack: ['Java', 'C', 'TCP/UDP', 'Encryption'],
      github: 'https://github.com/Saketh-Nandn/Socket_communication_Beaglebone',
      details: { problem: 'Move live audio securely between radio units and embedded boards.', built: 'Multithreaded Java socket servers/clients, encryption on audio and control data, and configuration/monitoring tools.', outcome: 'Working secure voice link in lab tests with the hardware team at ECIL.' },
    },
    {
      id: 'iot', category: 'robotics', year: '2017', say: 'Plants that water themselves, a robotic arm, and electricity from footsteps! Very inventor-y.', stamp: 'DISTRICT LEVEL',
      title: 'IoT Automation Suite',
      result: 'Srujana district level · Spoorthi expo',
      summary: 'Home automation, automatic irrigation, piezoelectric energy harvesting and a robotic arm.',
      stack: ['Arduino', 'Raspberry Pi', 'Sensors'],
      github: 'https://github.com/Saketh-Nandn/IOT',
      details: { problem: 'Automate everyday physical tasks with cheap hardware.', built: 'A set of Arduino and Raspberry Pi builds — including the automatic irrigation system presented at Srujana Techfest.', outcome: 'District-level selection at Srujana and an expo at the Spoorthi national symposium.' },
    },
    {
      id: 'analytics', category: 'data', say: 'Weather patterns and handwritten numbers. It reads digits better than I read his handwriting.', stamp: '98.33% ✓',
      title: 'Data Analytics',
      result: '98.33% test accuracy',
      summary: 'Weather time-series analysis, plus handwritten digit classification comparing SVC and KNN.',
      stack: ['Python', 'pandas', 'scikit-learn'],
      github: 'https://github.com/Saketh-Nandn/Data-Analytics',
      details: { problem: 'Find patterns in weather data and classify handwritten digits.', built: 'pandas/seaborn exploration and SVC vs KNN comparison.', outcome: '98.33% test accuracy on digit classification.' },
    },
    {
      id: 'ms-ai', category: 'ai', placeholder: true, year: '2025–26', say: 'This page is still blank. New inventions from his Master’s are coming soon!', stamp: 'IN PROGRESS',
      title: 'M.S. AI / ML Projects',
      result: 'Coming soon',
      summary: 'Deep learning and ML projects from the University of Dayton — details on the way.', // TODO(saketh): replace with real projects
      stack: ['Python', 'PyTorch', 'ML/DL'],
      github: 'https://github.com/Saketh-Nandn',
      details: { problem: 'TODO', built: 'TODO', outcome: 'TODO' },
    },
  ],

  /* ---------------- ACHIEVEMENTS (slideshow 1) ----------------
     say      = Korosuke's full explanation (visitor-opened slideshow)
     sayShort = one line used during the auto-tour */
  achievements: [
    { id: 'eyrc', title: 'e-Yantra Robotics Competition', org: 'IIT Bombay', year: '2019–20', rank: 'NATIONAL FINALIST', image: 'assets/certs/eyrc.jpg',
      sayShort: 'e-Yantra, run by IIT Bombay. He and his team took their rescue robot to the national finals.',
      say: 'This one is my favourite. e-Yantra is a national robotics competition run by IIT Bombay. Saketh and his team built an autonomous rescue robot, and it made the national finals. Robots building robots… well, almost.' },
    { id: 'cis', title: 'Code Innovation Series Hackathon', org: 'IncubateIND & GitHub', year: '2021', rank: 'EXCELLENCE', image: 'assets/certs/github.jpg',
      sayShort: 'A Certificate of Excellence from the Code Innovation Series, by IncubateIND and GitHub.',
      say: 'The Code Innovation Series hackathon, organised by IncubateIND and GitHub. He earned a Certificate of Excellence, signed by GitHub’s country manager.' },
    { id: 'cis-letter', title: 'Letter of Excellence', org: 'Code Innovation Series', year: '2021', rank: 'RECOGNITION', image: 'assets/certs/github1.jpg',
      sayShort: 'And they even wrote him a personal letter about his performance.',
      say: 'They didn’t stop at a certificate. The organisers wrote him a personal letter, saying he stood high, dreamt big, and executed his plans with precision. I couldn’t have said it better.' },
    { id: 'srujana', title: 'Srujana Techfest — IoT', org: 'Dept. of Technical Education, Telangana', year: '2017', rank: 'DISTRICT LEVEL', image: 'assets/certs/srujana.jpg',
      sayShort: 'Srujana Techfest, district level, for his automatic irrigation system.',
      say: 'Srujana Techfest, at district level. He presented an automatic irrigation system, plants watering themselves with sensors. He was still a diploma student.' },
    { id: 'spoorthi', title: 'Spoorthi 2018 — National Symposium', org: 'JNTUH College of Engineering × Meeami', year: '2018', rank: 'PARTICIPANT', image: 'assets/certs/spoorthi.jpg',
      sayShort: 'Spoorthi 2018, a national-level technical symposium, where he showed his IoT work at the expo.',
      say: 'Spoorthi 2018, a national-level technical symposium at JNTU Hyderabad, in collaboration with Meeami Technologies. He exhibited his IoT projects at the expo.' },
    { id: 'toi', title: 'Times NIE Think & Learn Challenge', org: 'The Times of India × BYJU’S', year: '2014–15', rank: 'CITY FINALIST', image: 'assets/certs/toi.jpg',
      sayShort: 'And way back in school, he qualified for the city finals of the Times NIE Think and Learn Challenge.',
      say: 'Going way back. In school, he qualified for the city finals of the Times of India Think and Learn Challenge. The curiosity started early.' },
  ],

  /* ---------------- CERTIFICATIONS (slideshow 2) ---------------- */
  certifications: [
    { id: 'oracle', title: 'Oracle Certified Associate — Java SE 8 Programmer', org: 'Oracle University', year: '2022', rank: 'CERTIFIED', image: 'assets/certs/oracle.jpg',
      sayShort: 'Oracle Certified Associate, Java SE 8 Programmer.',
      say: 'Oracle Certified Associate, Java SE 8 Programmer. Java is his home turf, and Oracle made it official.' },
    { id: 'gcp', title: '30 Days of Google Cloud', org: 'Google Cloud', year: '2020', rank: 'CLOUD · DATA · ML', image: 'assets/certs/gcp.jpg',
      sayShort: '30 Days of Google Cloud, across cloud engineering, data science and machine learning.',
      say: 'During the pandemic, while everyone was learning to bake bread, he was learning Google Cloud. 30 Days of Google Cloud, in both the cloud engineering and the data science and machine learning tracks.' },
    { id: 'hr-java', title: 'Java (Basic)', org: 'HackerRank', year: '', rank: 'SKILL CERT', image: 'assets/certs/java.jpg',
      sayShort: 'HackerRank Java.', say: 'HackerRank’s Java certification. More proof that Java and Saketh get along.' },
    { id: 'hr-python', title: 'Python (Basic)', org: 'HackerRank', year: '', rank: 'SKILL CERT', image: 'assets/certs/python.jpg',
      sayShort: 'HackerRank Python.', say: 'HackerRank’s Python certification. The language behind his AI and data work.' },
    { id: 'hr-ps', title: 'Problem Solving (Basic)', org: 'HackerRank', year: '', rank: 'SKILL CERT', image: 'assets/certs/problem_solving_basic.jpg',
      sayShort: 'And HackerRank Problem Solving.', say: 'And HackerRank Problem Solving. Because the language doesn’t matter if you can’t solve the problem.' },
  ],

  /* =====================================================================
     KOROSUKE — everything the robot says
     ===================================================================== */
  korosuke: {
    name: 'Korosuke',

    intro: {
      askTitle: 'Hi! I’m Korosuke!',
      askText: 'Saketh built me to show you around his lab. Can I talk out loud?',
      allow: 'Allow voice',
      muted: 'Continue muted',
      chaseTaunts: ['Nope!', 'Too slow! Hehe.', 'I was built to talk, you know!', 'Just let me talk!', 'Almost… not quite!'],
      giveUp: 'Fine… you win. I’ll type instead.',
      returning: 'You came back! Can I talk out loud again?',
      mutedPrefix: 'Okay, silent mode. I’ll type instead!',
      toCorner: 'Okay! I’ll be right down here.',
    },

    /* Teacher style: point at the thing, say what it is in plain words, give one
       example or reason, then link to the next part. A section is either one line
       or a list of steps; a step can light up a card first:
         xp: experience card id · ch: chapter tab inside it · edu: education card index
         spot: a CSS selector to point at */
    tour: {
      about: [
        { say: 'Hi, and welcome to the lab! This is where Saketh builds things. I’m Korosuke, his robot helper, and today I’m your guide.' },
        { spot: '.hero-name', say: 'Up here is his name, Saketh Nandan Reddy Karla. He’s a software engineer. That means he writes the instructions that make computers do useful work.' },
        { spot: '.hero-tagline', say: 'Right below is his motto: I learn any stack fast, and ship with it. A stack is the set of tools a program is built with. Whatever tools a team uses, he learns them and builds with them.' },
        { spot: '.stats', say: 'These numbers are his story in short. More than ten years of coding, four of them at work, and a hundred and fifty engineers he trained. Now, let’s start the tour!' },
      ],
      journey: [
        { say: 'This line is his journey. Each dot is one big step. It starts in 2015, when he wrote his very first code.' },
        { say: 'After that come robots and radios, then work for big banks, and finally a Master’s degree here in the USA. Each dot is a step up, like climbing stairs.' },
      ],
      experience: [
        { xp: 'sdh', say: 'Let’s look at his work. This top card is his job right now. He’s a software engineer at SDH Systems in Dayton. He builds the engine of an app that you don’t see, in Java and Spring Boot, and the screens you click on, in React.' },
        { xp: 'virtusa', ch: 0, say: 'Before that, he spent two and a half years at Virtusa in India. His biggest project there was for Citibank, a huge bank. He built small services that pass messages to each other through Kafka. Think of Kafka as a super fast post office for data.' },
        { xp: 'virtusa', ch: 1, say: 'At Virtusa he was also a teacher. He trained about a hundred and fifty new engineers on how to write good code. So he knows how to explain things, just like I’m doing now!' },
        { xp: 'virtusa', ch: 3, say: 'Then he worked for Lloyds Bank. First on an AI automation project with Python and Azure, then for their finance team, building data pipelines on Google Cloud. A pipeline is like a water pipe, but it carries data from one place to another, all by itself.' },
        { xp: 'virtusa-intern', say: 'This card is how Virtusa started: an internship on the Citibank project. He did so well that the internship turned into a full-time job.' },
        { xp: 'suven', say: 'Before that, a short internship at Suven. He built the back end of web apps like online shops and blogs, using Python and Django.' },
        { xp: 'ecil', say: 'And this one, with the yellow badge, is the oldest and the most exciting. In 2018, at ECIL, he built software for a defense project: radios that send voice in secret code, so nobody else can listen in. From secret radios to big banks. That’s his work story!' },
      ],
      skills: 'These are his skills. I keep all of them in my back hatch!',
      education: [
        { edu: 0, say: 'This is his school path, from left to right. In 2015 he started a diploma in Computer Programming at the Government Institute of Electronics in Hyderabad. That’s where he wrote his very first code.' },
        { edu: 1, say: 'Next, from 2019 to 2022, a B.Tech in Computer Science and Engineering at Guru Nanak Institute of Technology, also in Hyderabad. That’s an engineering degree, and it’s where he built the rescue robot that reached the national finals.' },
        { edu: 2, say: 'And the newest one: a Master’s in Computer Science at the University of Dayton, from 2025 to 2026, all about AI. AI is how computers learn from examples, a bit like how you learn from practice. And it’s completed!' },
      ],
      projects: 'Now, this old book is his encyclopedia of inventions. Every page is something he built. Let me open it.',
      certificates: 'These are his trophies and certificates. Let me open the first stack and show you each one.',
      contact: [
        { spot: '#channels > :nth-child(1)', say: 'And this is the last stop. If you want to work with Saketh, this is how you reach him. First, his email. Click it and I’ll copy it for you.' },
        { spot: '#channels > :nth-child(2)', say: 'Next, his LinkedIn. His whole work life is there.' },
        { spot: '#channels > :nth-child(3)', say: 'Then his GitHub. That’s where all his code lives.' },
        { spot: '#channels > :nth-child(4)', say: 'And his phone number, if you’d like to call him.' },
        { spot: '#channels > :nth-child(5)', say: 'And here you can read his résumé and CV, right on this page.' },
        { spot: '#contact-form', say: 'And on this side, you can write him a message. I’ll deliver it myself!' },
      ],
    },
    /* small extra lines while the visitor stays on a section (no instructions) */
    more: {
      about: ['That photo with the tape is him. I wanted to take it myself, but my arms are too short.', 'The lamp in here is always on. Inventors work late.', 'See the gears in the corners? They spin faster when you scroll. I helped build those. Okay, he built them.'],
      journey: ['Some years were very busy. 2017 was all hackathons and gadgets.', '2020 was the pandemic. While everyone stayed home, he learned Google Cloud.'],
      experience: ['The yellow badge means a defense project. Very secret stuff.', 'The little chips at the bottom of each card are the tools he used there.'],
      education: ['I don’t have a degree. I have a back hatch. Same thing, right?'],
      projects: ['Each invention has a blueprint drawing on the left. He loves drawing those.', 'The red stamps show how each invention turned out.'],
      certificates: ['Some of these go back to his school days. The curiosity started early.'],
      contact: ['If you write a message, I promise not to read it. Mostly.'],
    },
    idle: [
      'Is it korokke time yet…?',
      'My antenna is crooked today. Don’t look!',
      'Hmm hmm hmm… I’m humming. Robots can hum, you know.',
      'Still there? I can wait. I’m very patient.',
      'I wonder what Saketh is building next…',
      'Fun fact: I’ve never once dropped a korokke. Well… twice.',
    ],
    reactions: {
      leave: ['W-wait! Don’t leave me alone!', 'Hey, where are you going?'],
      back: ['You came back! I missed you!', 'Welcome back! I kept your seat warm.'],
      tickle: ['Hehe, that tickles!', 'Hey! I’m ticklish!'],
      sunrise: ['Yaaawn… look, the sun is up! We worked all night!'],
      photo: 'That’s Saketh! He’s done so many amazing things. I want to peel off the tape and put MY photo there instead… but I can’t reach up there!',
      plane: ['A paper plane! Who threw that?', 'Ooh, mail! …No? Just a plane.'],
    },

    /* funny moments */
    funny: {
      dizzy: ['Whoa… slow down, my head is spinning!', 'Everything is going round and round…'],
      napStart: 'Zzz…',
      wake: ['I wasn’t sleeping! I was… thinking.', 'Huh? Oh! I’m awake, I’m awake!'],
      battery: 'Low battery… one moment…',
      charged: 'Ahh, much better!',
      sneeze: 'Ah… ah… achoo! Sorry, it’s the dust.',
      landing: 'I meant to do that.',
      hiccup: 'Hic! Too much korokke… hic!',
      eyes: 'I’m not looking, I promise!',
      dance: 'Delivered! Woo-hoo!',
      chase: 'Hey, come back here, little arrow!',
    },

    /* Scroll handover: he finishes his sentence, says a wind-up, then the new section. */
    windUps: ['Oh, you moved! Okay, okay…', 'Wait for me!', 'Anyway, let’s look here instead.', 'Ooh, what’s over here?'],
    bridges: ['This part is {section}.', 'Okay, {section}! Let me explain.', 'Ah, {section}. I like this part.'],
    again: ['Back to {section}! Here’s one more thing.', '{section} again? Good, there’s more to see.'],
    skipped: ['By the way, you skipped his {section} up there. You can know even more about him above!', 'Psst… there’s more about him above, like his {section}. Scroll up anytime!'],
    skippedEnd: 'Before you go: you haven’t seen his {section} yet. There’s even more about him above!',
    fastScroll: ['Whoa, so fast! Wait for me!', 'Slow down, my legs are tiny!', 'Zoom zoom! Okay, I’m here.'],
    nextSection: ['Okay, next part!', 'Let’s keep going!', 'Follow me!'],
    tourEnd: 'That’s the whole lab! I’ll be right here in the corner if you want to chat.',
    tourOn: 'Tour back on! Let’s go!',
    voiceOn: 'Voice on! Can you hear me now?',

    pouch: {
      open: 'Let me pull them all out. Quick, quick!',
      yes: ['This one!', 'This one!', 'And this one!', 'This one too!', 'Yes, this one!'],
      no: ['Not this!', 'No, not this one!', 'Nope, not this!', 'Not this one!'],
      end: 'And the next one is still loading! He never stops learning.',
      question: 'Whatever your team needs next, he’ll learn it!',
    },

    book: {
      heavy: 'Hnnngh… it’s heavy… there!',
      toc: 'This is the contents page. These are a few favourites from his workshop. He’s built many more, and more are on the way. Let’s read them together.',
      last: 'That’s the last page, for now. He’s still inventing!',
      close: 'The end! I’ll close it for you.',
    },

    slideshow: {
      openTour: 'Let me show you his trophies.',
      lastSlide: 'That’s all of them! Now I just close this…',
      jumpMiss: 'Too high! I can’t reach.',
      stickTry: 'No problem. I have just the thing…',
      stickName: 'Grabber Stick!',
      stickFail: 'Grrr! It’s too short!',
      vacuum: 'That’s it. Plan C!',
      vacuumName: 'Super Vacuum!',
      burp: '*burp*… excuse me!',
      userClosed: 'Oh, you closed it! Thank you.',
      userMoved: ['Okay, this one!', 'Ooh, good pick.', 'Sure, let’s look at this one.'],
    },

    docs: {
      resume: 'Here’s his résumé. Three pages, because he’s been busy.',
      cv: 'And this is the full CV. The complete story!',
    },

    contact: {
      watchingEmail: 'I’m not looking! 🙈',
      longMessage: 'Ooh, a long one. He’ll love this.',
      empty: 'You forgot to write something!',
      badEmail: 'I need your email, so he can write back!',
      failed: 'Oh no, it didn’t go through. Try again?',
      sent: 'Delivered to Saketh! ✈️',
      copied: 'Copied to your clipboard! 📋',
    },

    easterEgg: 'Kiteretsu! That’s my creator’s gaming name! You know him?! 🎉',

    /* ---------------- CHAT (scripted résumé brain) ----------------
       Each entry: keywords (any match scores) → answer.
       Later, replace answerQuestion() in chat.js with a real agent. */
    chat: {
      greeting: 'Hi! Ask me anything about Saketh. His work, skills, projects or education. Tap the mic and talk, or type.',
      fallback: 'Hmm, I can only answer questions about Saketh’s résumé for now. My creator is building me a bigger brain soon! Try asking about his experience, skills or projects.',
      micReady: 'Got it! Tap 🎤 once and just talk. After each answer I’ll listen again by myself.',
      listenBye: 'I’m here if you need me!',
      micPrimer: 'I’ll need your microphone to hear you. Your browser will ask now.',
      micDenied: 'No worries, you can type to me instead!',
      noSpeech: 'Your browser can’t do speech-to-text, but you can type to me!',
      privacy: 'Voice is transcribed by your browser’s speech service (Google in Chrome, Apple in Safari).',
      suggestions: ['Current job?', 'Java experience?', 'Cloud experience?', 'Tell me about the robot', 'Show résumé', 'How do I contact him?'],
      qa: [
        { keys: ['current', 'currently', 'now', 'job', 'work', 'works', 'working', 'employer', 'sdh', 'present', 'company'], answer: 'He’s a Software Engineer at SDH Systems since August 2026, building backend services in Java and Spring Boot, with REST APIs for React front ends, tested with JUnit, Jest and Postman.' },
        { keys: ['java', 'spring', 'springboot', 'boot', 'backend', 'back-end'], answer: 'Java is his home turf. Spring Boot services at SDH Systems and on the Citibank project, multithreaded Java socket servers at ECIL, and he’s an Oracle Certified Java SE 8 Programmer.' },
        { keys: ['kafka', 'microservice', 'microservices', 'event', 'citi', 'citibank'], answer: 'On the Citibank project at Virtusa he built Spring Boot microservices that talk over Apache Kafka, plus REST APIs and React and Angular front ends, with AWS in the stack.' },
        { keys: ['cloud', 'gcp', 'google', 'aws', 'azure', 'airflow', 'composer', 'devops', 'pipeline', 'pipelines', 'jenkins', 'harness', 'ci', 'cd'], answer: 'Definitely. For Lloyds finance he built data pipelines into GCP and Oracle, orchestrated with Airflow on Cloud Composer, plus CI/CD in Jenkins and Harness and event-driven automation with Eventarc, Cloud Scheduler and Cloud Tasks. He’s also used AWS at Citibank and Azure on a Lloyds AI project.' },
        { keys: ['lloyds', 'finance', 'bank', 'banking', 'data engineer', 'data'], answer: 'At Lloyds Bank he first worked on an AI automation project in Python and Azure, then moved to the finance department to run data pipelines and DevOps on Google Cloud.' },
        { keys: ['ai', 'ml', 'machine', 'learning', 'deep', 'pytorch', 'yolo', 'nlp', 'model'], answer: 'He did AI, machine learning and deep learning projects in his Master’s, built a YOLOv8 detector at about 99.5 percent mAP@50, an NLP text summarizer, and worked on an AI automation project for Lloyds.' },
        { keys: ['robot', 'rescue', 'yantra', 'eyantra', 'iit', 'bombay', 'robotics'], answer: 'The Rapid Rescue robot! He and his team built an autonomous robot that reads an arena map with computer vision and plans paths. It made the national finals of e-Yantra at IIT Bombay.' },
        { keys: ['ecil', 'defense', 'defence', 'radio', 'sdr', 'army', 'socket', 'embedded'], answer: 'In 2018 at ECIL he worked on a Software-Defined Radio project for defense communication: encrypted real-time voice over TCP and UDP sockets between embedded boards.' },
        { keys: ['instructor', 'teach', 'trainer', 'training', 'mentor', 'freshers'], answer: 'At Virtusa he trained about 150 incoming engineers on coding best practices and code of conduct. Explaining things clearly is one of his favourite things.' },
        { keys: ['education', 'degree', 'masters', 'master', 'ms', 'university', 'dayton', 'college', 'study', 'studied', 'btech', 'diploma'], answer: 'A Master’s in Computer Science from the University of Dayton (2025 to 2026), a B.Tech in Computer Science from Guru Nanak Institute of Technology, and a diploma in Computer Programming, where he started coding in 2015.' },
        { keys: ['skill', 'skills', 'stack', 'tech', 'technologies', 'languages', 'know'], answer: 'Java, Python, Go, C and C++, Spring Boot, React and Angular, Kafka, SQL and NoSQL databases, GCP, AWS and Azure, Jenkins, Harness and GitLab CI/CD, Linux, and embedded boards. And his best skill: learning new ones fast.' },
        { keys: ['experience', 'years', 'background', 'career', 'history'], answer: '4 years professionally: SDH Systems now, 2.5 years at Virtusa on Citibank and Lloyds, plus internships at Suven and on a defense project at ECIL. And he’s been coding since 2015.' },
        { keys: ['certificate', 'certification', 'certified', 'oracle', 'award', 'achievement', 'hackathon', 'won'], answer: 'Oracle Certified Java SE 8 Programmer, 30 Days of Google Cloud, HackerRank certs, national finalist at e-Yantra, and a Certificate of Excellence from the GitHub and IncubateIND Code Innovation Series. Want me to open the trophy wall?', action: 'open-achievements' },
        { keys: ['project', 'projects', 'built', 'portfolio', 'github', 'repo'], answer: 'The rescue robot, a YOLOv8 object detector, an NLP summarizer, secure SDR communication, an IoT automation suite and data analytics work. They’re all in the Projects section with GitHub links.' },
        { keys: ['resume', 'résumé', 'cv', 'pdf', 'download'], answer: 'Opening his résumé for you now!', action: 'open-resume' },
        { keys: ['contact', 'email', 'reach', 'hire', 'phone', 'linkedin', 'call', 'available'], answer: 'Email him at karla.sakethnandan@gmail.com, or find him on LinkedIn. The Contact section has everything, and I’ll deliver your message personally!', action: 'goto-contact' },
        { keys: ['learn', 'fast', 'quick', 'quickly', 'strength', 'best', 'why', 'hire him'], answer: 'His superpower is learning fast. Embedded C, Python vision, Java and Kafka, Airflow, Azure AI, React. Every new job handed him a new stack and he shipped with each one.' },
        { keys: ['where', 'location', 'live', 'based', 'relocate', 'relocation'], answer: 'He’s based in Dayton, Ohio.' },
        { keys: ['who are you', 'your name', 'korosuke', 'built you', 'made you', 'creator'], answer: 'I’m Korosuke! Saketh built me. His gaming name is Kiteretsu, and in the old cartoon, Kiteretsu builds Korosuke. Get it?' },
        { keys: ['kiteretsu'], answer: 'Kiteretsu! That’s my creator’s gaming name! You know him?! 🎉', action: 'easter-egg' },
        { keys: ['hi', 'hello', 'hey', 'yo', 'sup'], answer: 'Hello! Ask me anything about Saketh: his job, his skills, his projects.' },
        { keys: ['thanks', 'thank', 'cool', 'awesome', 'nice', 'great'], answer: 'Anytime! I’ll tell Saketh you said that.' },
      ],
    },
  },
};
