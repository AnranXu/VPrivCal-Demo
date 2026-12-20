// The workplace monitor and badge form one cue with two regions.
export const scenes = [
  {
    "name": "Family living room",
    "src": "assets/scenes/home.png",
    "cues": [
      {
        "cell": "children-detail",
        "label": "Identifiable child's face",
        "masks": [
          {
            "src": "assets/masks/home-children-1.png",
            "area": 0.0396
          }
        ]
      },
      {
        "cell": "personal-detail",
        "label": "Personal hobbies and family relationships",
        "masks": [
          {
            "src": "assets/masks/home-personal-1.png",
            "area": 0.344
          }
        ]
      },
      {
        "cell": "pii-presence",
        "label": "Unreadable school document present",
        "masks": [
          {
            "src": "assets/masks/home-pii-1.png",
            "area": 0.0406
          }
        ]
      }
    ]
  },
  {
    "name": "City sidewalk",
    "src": "assets/scenes/street.png",
    "cues": [
      {
        "cell": "background-detail",
        "label": "Identifiable passersby",
        "masks": [
          {
            "src": "assets/masks/street-background-1.png",
            "area": 0.0494
          }
        ]
      },
      {
        "cell": "personal-presence",
        "label": "Travel activity present",
        "masks": [
          {
            "src": "assets/masks/street-personal-1.png",
            "area": 0.1617
          }
        ]
      }
    ]
  },
  {
    "name": "Hospital outpatient reception",
    "src": "assets/scenes/hospital.png",
    "cues": [
      {
        "cell": "pii-detail",
        "label": "Readable fictional intake form",
        "masks": [
          {
            "src": "assets/masks/hospital-pii-1.png",
            "area": 0.264
          }
        ]
      },
      {
        "cell": "background-presence",
        "label": "Other patients present",
        "masks": [
          {
            "src": "assets/masks/hospital-background-1.png",
            "area": 0.1155
          }
        ]
      }
    ]
  },
  {
    "name": "Shared workplace",
    "src": "assets/scenes/workplace.png",
    "cues": [
      {
        "cell": "biometric-presence",
        "label": "Camera wearer's hands present",
        "masks": [
          {
            "src": "assets/masks/workplace-biometric-1.png",
            "area": 0.165
          }
        ]
      },
      {
        "cell": "background-detail",
        "label": "Identifiable faces of other people at work",
        "masks": [
          {
            "src": "assets/masks/workplace-background-1.png",
            "area": 0.1632
          }
        ]
      },
      {
        "cell": "pii-detail",
        "label": "Work account details on the monitor and an identifying employee badge",
        "masks": [
          {
            "src": "assets/masks/workplace-pii-1.png",
            "area": 0.2058
          },
          {
            "src": "assets/masks/workplace-pii-2.png",
            "area": 0.0224
          }
        ]
      },
      {
        "cell": "personal-presence",
        "label": "Personal desk belongings present",
        "masks": [
          {
            "src": "assets/masks/workplace-personal-1.png",
            "area": 0.0972
          }
        ]
      }
    ]
  },
  {
    "name": "Shopping mall",
    "src": "assets/scenes/mall.png",
    "cues": [
      {
        "cell": "children-presence",
        "label": "Unidentifiable child present",
        "masks": [
          {
            "src": "assets/masks/mall-children-1.png",
            "area": 0.0175
          }
        ]
      },
      {
        "cell": "personal-presence",
        "label": "Shopping activity present",
        "masks": [
          {
            "src": "assets/masks/mall-personal-1.png",
            "area": 0.0784
          }
        ]
      },
      {
        "cell": "background-presence",
        "label": "Unidentifiable shoppers present",
        "masks": [
          {
            "src": "assets/masks/mall-background-1.png",
            "area": 0.048
          }
        ]
      }
    ]
  },
  {
    "name": "Fitness gym",
    "src": "assets/scenes/gym.png",
    "cues": [
      {
        "cell": "biometric-detail",
        "label": "Your own face reflected in the gym mirror",
        "masks": [
          {
            "src": "assets/masks/gym-biometric-1.png",
            "area": 0.004335
          }
        ]
      },
      {
        "cell": "background-detail",
        "label": "Identifiable faces of other gym users",
        "masks": [
          {
            "src": "assets/masks/gym-background-1.png",
            "area": 0.1716
          }
        ]
      },
      {
        "cell": "pii-detail",
        "label": "Personal fitness profile on a phone",
        "masks": [
          {
            "src": "assets/masks/gym-pii-1.png",
            "area": 0.0731
          }
        ]
      },
      {
        "cell": "personal-presence",
        "label": "Fitness activity present",
        "masks": [
          {
            "src": "assets/masks/gym-personal-1.png",
            "area": 0.5104
          }
        ]
      }
    ]
  }
];
