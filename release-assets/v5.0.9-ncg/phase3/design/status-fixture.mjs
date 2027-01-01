// Generated local QA fixture; no official game, no live connection.
export default [
  {
    "label": "Pregame QA fixture",
    "score": [
      0,
      0
    ],
    "period": "1",
    "clocks": {
      "footballSeconds": 600,
      "footballStatus": "STOPPED",
      "gameLengthSeconds": 0,
      "gameLengthStatus": "NOT_STARTED",
      "masterZuluIndependent": true,
      "breakRemainingSeconds": null,
      "breakHeld": false
    },
    "status": {
      "model": "GC-NCG-STATUS-1",
      "sessionId": "qa-review",
      "gameId": "QA-NCG-REVIEW",
      "runId": "QA-NCG-REVIEW-R01",
      "sourceRevision": 0,
      "frameSequence": 0,
      "sourceGl": 0,
      "teams": [
        {
          "id": "QA Away",
          "fatigue": {
            "status": "NOT_MEASURED",
            "value": null,
            "gameOnlyAtLaunch": 0
          },
          "strength": {
            "status": "LOCKED_SOURCE",
            "value": 93,
            "offense": 94,
            "defense": 92
          },
          "momentum": {
            "status": "BASELINE",
            "value": 50,
            "sample": 0
          },
          "poise": {
            "status": "NOT_MEASURED",
            "value": null,
            "sample": 0
          }
        },
        {
          "id": "QA Home",
          "fatigue": {
            "status": "NOT_MEASURED",
            "value": null,
            "gameOnlyAtLaunch": 0
          },
          "strength": {
            "status": "LOCKED_SOURCE",
            "value": 88,
            "offense": 87,
            "defense": 89
          },
          "momentum": {
            "status": "BASELINE",
            "value": 50,
            "sample": 0
          },
          "poise": {
            "status": "NOT_MEASURED",
            "value": null,
            "sample": 0
          }
        }
      ]
    }
  },
  {
    "label": "In-game QA fixture",
    "score": [
      21,
      10
    ],
    "period": "2",
    "clocks": {
      "footballSeconds": 106,
      "footballStatus": "STOPPED",
      "gameLengthSeconds": 3300,
      "gameLengthStatus": "RUNNING",
      "masterZuluIndependent": true,
      "breakRemainingSeconds": null,
      "breakHeld": false
    },
    "status": {
      "model": "GC-NCG-STATUS-1",
      "sessionId": "qa-review",
      "gameId": "QA-NCG-REVIEW",
      "runId": "QA-NCG-REVIEW-R01",
      "sourceRevision": 1787,
      "frameSequence": 1787,
      "sourceGl": 3296,
      "teams": [
        {
          "id": "QA Away",
          "fatigue": {
            "status": "ESTIMATE",
            "value": 11.206358444851324,
            "offenseUnit": 11.206358444851324,
            "defenseUnit": 8.431452726914618,
            "gameOnly": true
          },
          "strength": {
            "status": "LOCKED_SOURCE",
            "value": 93,
            "offense": 94,
            "defense": 92
          },
          "momentum": {
            "status": "ESTIMATE",
            "value": 63.71935661157664,
            "sample": 12
          },
          "poise": {
            "status": "ESTIMATE",
            "value": 62.5,
            "sample": 12,
            "successful": 8,
            "pressure": {
              "CRITICAL": {
                "n": 12,
                "s": 8
              },
              "LATE": {
                "n": 0,
                "s": 0
              },
              "OT": {
                "n": 0,
                "s": 0
              }
            }
          }
        },
        {
          "id": "QA Home",
          "fatigue": {
            "status": "ESTIMATE",
            "value": 15.074628596107766,
            "offenseUnit": 5.872706651591343,
            "defenseUnit": 15.074628596107766,
            "gameOnly": true
          },
          "strength": {
            "status": "LOCKED_SOURCE",
            "value": 88,
            "offense": 87,
            "defense": 89
          },
          "momentum": {
            "status": "ESTIMATE",
            "value": 36.28064338842336,
            "sample": 12
          },
          "poise": {
            "status": "ESTIMATE",
            "value": 37.5,
            "sample": 12,
            "successful": 4,
            "pressure": {
              "CRITICAL": {
                "n": 12,
                "s": 4
              },
              "LATE": {
                "n": 0,
                "s": 0
              },
              "OT": {
                "n": 0,
                "s": 0
              }
            }
          }
        }
      ]
    }
  }
];
