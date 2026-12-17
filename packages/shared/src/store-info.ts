export const STORE_INFO = {
  brand: "FuturisticIOx",
  shortBrand: "Fiox",
  tagline:
    "Arduino, Raspberry Pi, ESP32, STM32, PLC Automation, Industrial Sensors & Robotics Store",
  location: "Gurgaon - 122001, Haryana, India",
  phoneDisplay: "+91 88600 55120",
  phoneHref: "tel:+918860055120",
  whatsappNumber: "918860055120",
  whatsappUrl: "https://wa.me/918860055120",
  email: "futuristiciox@gmail.com",
  telegramDirect: "https://t.me/+918860055120",
  telegramGroup: "https://t.me/futuristiciox",
  googleMaps: "https://g.page/r/CZht5LNjbWQuEA0",
  customerFormUrl: "https://forms.gle/4XHmaAej7zaQ7bwz5",
  founder: {
    name: "Govind Singh Rathore",
    role: "Founder & Principal Automation Engineer",
    hometown: "Udaipur, Rajasthan",
    education: "Polytechnic Diploma & AMIE (B.E.) in Mechanical Engineering",
    experience: "9+ Years in Industrial Automation, PLC/HMI & IoT Systems",
    previousRole:
      "6 years at Maruti Suzuki India Ltd, Manesar (Bumper Shop & Car Body Paint Shop — Mitsubishi PLC, GOT-HMI, CC-Link, Yaskawa Painting Robots, Pneumatics & Hydraulics)",
    currentRole:
      "3+ years leading FuturisticIOx Gurgaon — IoT controllers, Embedded Systems, Arduino, ESP32, Raspberry Pi, STM32, LoRa/RF telemetry & custom hardware procurement",
    github: "https://github.com/gsrathore97",
    linkedin: "https://www.linkedin.com/in/gsrathore97/",
  },
  socials: [
    {
      label: "YouTube (Projects)",
      handle: "@futuristiciox",
      href: "https://youtube.com/channel/UCEe36ha5cQOP0FS48C0igkg",
    },
    {
      label: "YouTube (Trainings)",
      handle: "@FuturisticIOx_Trainings",
      href: "https://youtube.com/@FuturisticIOx_Trainings",
    },
    {
      label: "Instagram",
      handle: "@futuristiciox",
      href: "https://www.instagram.com/futuristiciox/",
    },
    {
      label: "LinkedIn",
      handle: "FuturisticIOx",
      href: "https://www.linkedin.com/company/futuristiciox/",
    },
    {
      label: "Telegram Community",
      handle: "t.me/futuristiciox",
      href: "https://t.me/futuristiciox",
    },
    {
      label: "Facebook",
      handle: "FuturisticIOx",
      href: "https://m.facebook.com/101023812458854/",
    },
    {
      label: "X / Twitter",
      handle: "@futuristiciox_",
      href: "https://mobile.twitter.com/futuristiciox_",
    },
  ],
  ecosystemPartners: [
    {
      service: "PCB Printing & Fabrication",
      partner: "Fuzzy Global Technology",
      location: "Noida",
      phone: "+91 93184 46562",
      href: "tel:+919318446562",
      description: "Custom single/multi-layer PCB manufacturing from Gerber files.",
    },
    {
      service: "3D Printing & Prototyping",
      partner: "Gurgaon 3D Lab",
      location: "Gurgaon",
      phone: "+91 97175 61260",
      href: "tel:+919717561260",
      description: "PLA/ABS/PETG functional enclosures, brackets & robotics chassis parts.",
    },
    {
      service: "PCB Soldering & Assembly",
      partner: "Gurgaon Assembly Studio",
      location: "Gurgaon",
      phone: "+91 93196 79885",
      href: "tel:+919319679885",
      description: "SMD/THT soldering, board rework & custom wiring harnesses.",
    },
    {
      service: "3D CAD Modeling & Design",
      partner: "Pulkit Batra",
      location: "Gurgaon",
      phone: "+91 90098 67010",
      href: "tel:+919009867010",
      description: "Mechanical enclosure CAD, tolerance fitment & product design.",
    },
  ],
  readyProjects: [
    {
      sno: 1,
      title: "WiFi Home Automation (3 Lights + 1 Fan Speed Control)",
      description:
        "Local Wi-Fi IoT smart controller with smartphone/PC web interface and TRIAC fan dimmer.",
      tags: ["ESP32 / ESP8266", "Local WiFi", "Relay + Dimmer"],
    },
    {
      sno: 2,
      title: "Bluetooth Robot Car (Mobile App Operated)",
      description:
        "4WD/2WD robotic chassis with L298N motor driver, HC-05 Bluetooth module & Android app control.",
      tags: ["Arduino", "HC-05", "Robotics"],
    },
    {
      sno: 3,
      title: "Human Motion Detection SMS & Call Alert System",
      description:
        "PIR motion sensor integrated with ESP32 and SIM800L GSM module for instant SMS and phone call alerts.",
      tags: ["ESP32", "SIM800L", "PIR Sensor"],
    },
    {
      sno: 4,
      title: "IoT Smart Water Irrigation Monitoring System",
      description:
        "Soil moisture & automated pump controller with ESP8266 NodeMCU and cloud dashboard integration.",
      tags: ["ESP8266", "Automation", "IoT"],
    },
    {
      sno: 5,
      title: "Raspberry Pi to Raspberry Pi LoRa SX1278 Long-Range Link",
      description:
        "Long-range sub-GHz wireless telemetry bridge using LoRa SX1278 and ESP32/Arduino serial pipeline.",
      tags: ["Raspberry Pi", "LoRa SX1278", "Telemetry"],
    },
    {
      sno: 6,
      title: "DIY Edith Smart Glasses (Location Address & Translation)",
      description:
        "Wearable HUD project combining OLED optics, GPS/location lookup and real-time language translation.",
      tags: ["Wearable", "OLED", "IoT"],
    },
  ],
} as const;
