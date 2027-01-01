// Generated fictional committed-envelope fixtures. No live game or actual route.
export default [
  {
    "label": "Run +8 | in bounds",
    "projection": {
      "version": "GC-NCG-RECONSTRUCTION-1",
      "source": {
        "releaseId": "5.0.9_NCG",
        "sessionId": "qa-review",
        "gameId": "NCG-QA-RECONSTRUCTION",
        "runId": "qa-fixture-run",
        "sourceHistoryIndex": 0,
        "sourceGl": 8000,
        "frameSequence": 1,
        "sourceRevision": 1,
        "evidenceDigest": "e9c8315ebf68b4fdc3b65188bf9906204b135095a14129af343f7aafbfa3a98f",
        "annotationId": "ee2eacca5cf278dbf4b49aa741d948c0342e701e7286298bab866c3343e33e75"
      },
      "confirmed": {
        "description": "Run for 8 yards in bounds",
        "team": 0,
        "period": "4",
        "clock": 402,
        "preSpot": 30,
        "preX": 30,
        "endpoint": 38,
        "endX": 38,
        "creditedYards": 8,
        "rawYards": 8,
        "bounds": "IN_BOUNDS",
        "lineToGainX": 37,
        "postPossession": 0,
        "postOwnSpot": 38,
        "formation": null,
        "direction": null,
        "airYards": null,
        "catchSpot": null,
        "finishMechanism": null,
        "category": "RUN",
        "ruling": null,
        "down": 2,
        "distance": 7,
        "points": 0,
        "scoringTeam": null,
        "preResolutionScore": [
          14,
          14
        ],
        "scoreAfter": [
          14,
          14
        ]
      },
      "annotation": {
        "status": "ILLUSTRATIVE",
        "selected": {
          "familyId": "F3",
          "variantId": "F3-V1",
          "formation": "SHOTGUN_EXAMPLE",
          "kind": "RUN",
          "lane": "RIGHT",
          "depth": null,
          "finish": "IN_BOUNDS",
          "finishSide": null,
          "geometry": {
            "start": {
              "x": 30,
              "y": 0.5
            },
            "control": {
              "x": 34,
              "y": 0.75
            },
            "end": {
              "x": 38,
              "y": 0.75
            },
            "coordinateType": "SCHEMATIC"
          },
          "classification": "ILLUSTRATIVE_NOT_OBSERVED",
          "narration": "Shotgun example · run · right"
        },
        "alternatives": [
          {
            "familyId": "F1",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "RUN",
            "lane": "LEFT",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · run · left",
            "variants": [
              {
                "variantId": "F1-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 34,
                    "y": 0.25
                  },
                  "end": {
                    "x": 38,
                    "y": 0.25
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F2",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "RUN",
            "lane": "CENTER",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · run · center",
            "variants": [
              {
                "variantId": "F2-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 34,
                    "y": 0.5
                  },
                  "end": {
                    "x": 38,
                    "y": 0.5
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F3",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "RUN",
            "lane": "RIGHT",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · run · right",
            "variants": [
              {
                "variantId": "F3-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 34,
                    "y": 0.75
                  },
                  "end": {
                    "x": 38,
                    "y": 0.75
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          }
        ],
        "notice": "Illustrative reconstruction only; formation, lane, pass concept and sideline are not recorded or observed. The source-confirmed outcome is unchanged."
      }
    }
  },
  {
    "label": "Run +8 | out of bounds",
    "projection": {
      "version": "GC-NCG-RECONSTRUCTION-1",
      "source": {
        "releaseId": "5.0.9_NCG",
        "sessionId": "qa-review",
        "gameId": "NCG-QA-RECONSTRUCTION",
        "runId": "qa-fixture-run",
        "sourceHistoryIndex": 1,
        "sourceGl": 8000,
        "frameSequence": 2,
        "sourceRevision": 2,
        "evidenceDigest": "567ac5a1d561efb682227c67015255418fd4e7efed94578990ffd26e40f46c3a",
        "annotationId": "ead52d354b3eb0b4c74fa93bca7e03ffcaba550b47eadaaad8a2c589f050dce9"
      },
      "confirmed": {
        "description": "Run for 8 yards out of bounds",
        "team": 0,
        "period": "4",
        "clock": 402,
        "preSpot": 30,
        "preX": 30,
        "endpoint": 38,
        "endX": 38,
        "creditedYards": 8,
        "rawYards": 8,
        "bounds": "OUT_OF_BOUNDS",
        "lineToGainX": 37,
        "postPossession": 0,
        "postOwnSpot": 38,
        "formation": null,
        "direction": null,
        "airYards": null,
        "catchSpot": null,
        "finishMechanism": null,
        "category": "RUN",
        "ruling": null,
        "down": 2,
        "distance": 7,
        "points": 0,
        "scoringTeam": null,
        "preResolutionScore": [
          14,
          14
        ],
        "scoreAfter": [
          14,
          14
        ]
      },
      "annotation": {
        "status": "ILLUSTRATIVE",
        "selected": {
          "familyId": "F1",
          "variantId": "F1-V2",
          "formation": "SHOTGUN_EXAMPLE",
          "kind": "RUN",
          "lane": "LEFT",
          "depth": null,
          "finish": "OUT_OF_BOUNDS",
          "finishSide": "RIGHT_SIDELINE",
          "geometry": {
            "start": {
              "x": 30,
              "y": 0.5
            },
            "control": {
              "x": 34,
              "y": 0.25
            },
            "end": {
              "x": 38,
              "y": 1
            },
            "coordinateType": "SCHEMATIC"
          },
          "classification": "ILLUSTRATIVE_NOT_OBSERVED",
          "narration": "Shotgun example · run · left · illustrated right sideline"
        },
        "alternatives": [
          {
            "familyId": "F1",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "RUN",
            "lane": "LEFT",
            "finish": "OUT_OF_BOUNDS",
            "possibleFinishSides": [
              "LEFT_SIDELINE",
              "RIGHT_SIDELINE"
            ],
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · run · left",
            "variants": [
              {
                "variantId": "F1-V1",
                "finishSide": "LEFT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 34,
                    "y": 0.25
                  },
                  "end": {
                    "x": 38,
                    "y": 0
                  },
                  "coordinateType": "SCHEMATIC"
                }
              },
              {
                "variantId": "F1-V2",
                "finishSide": "RIGHT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 34,
                    "y": 0.25
                  },
                  "end": {
                    "x": 38,
                    "y": 1
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F2",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "RUN",
            "lane": "CENTER",
            "finish": "OUT_OF_BOUNDS",
            "possibleFinishSides": [
              "LEFT_SIDELINE",
              "RIGHT_SIDELINE"
            ],
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · run · center",
            "variants": [
              {
                "variantId": "F2-V1",
                "finishSide": "LEFT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 34,
                    "y": 0.5
                  },
                  "end": {
                    "x": 38,
                    "y": 0
                  },
                  "coordinateType": "SCHEMATIC"
                }
              },
              {
                "variantId": "F2-V2",
                "finishSide": "RIGHT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 34,
                    "y": 0.5
                  },
                  "end": {
                    "x": 38,
                    "y": 1
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F3",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "RUN",
            "lane": "RIGHT",
            "finish": "OUT_OF_BOUNDS",
            "possibleFinishSides": [
              "LEFT_SIDELINE",
              "RIGHT_SIDELINE"
            ],
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · run · right",
            "variants": [
              {
                "variantId": "F3-V1",
                "finishSide": "LEFT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 34,
                    "y": 0.75
                  },
                  "end": {
                    "x": 38,
                    "y": 0
                  },
                  "coordinateType": "SCHEMATIC"
                }
              },
              {
                "variantId": "F3-V2",
                "finishSide": "RIGHT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 34,
                    "y": 0.75
                  },
                  "end": {
                    "x": 38,
                    "y": 1
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          }
        ],
        "notice": "Illustrative reconstruction only; formation, lane, pass concept and sideline are not recorded or observed. The source-confirmed outcome is unchanged."
      }
    }
  },
  {
    "label": "Pass +23 | in bounds",
    "projection": {
      "version": "GC-NCG-RECONSTRUCTION-1",
      "source": {
        "releaseId": "5.0.9_NCG",
        "sessionId": "qa-review",
        "gameId": "NCG-QA-RECONSTRUCTION",
        "runId": "qa-fixture-run",
        "sourceHistoryIndex": 2,
        "sourceGl": 8000,
        "frameSequence": 3,
        "sourceRevision": 3,
        "evidenceDigest": "fed0547f50f442b5d935fc06b3053e1c6c12d0fe2d4c642f2a89292a6c9e1b55",
        "annotationId": "535f2864a6298bae845adb5f159d079ad700b1146b5a0e1b46397d6375d86dd8"
      },
      "confirmed": {
        "description": "Pass complete for 23 yards in bounds",
        "team": 0,
        "period": "4",
        "clock": 402,
        "preSpot": 30,
        "preX": 30,
        "endpoint": 53,
        "endX": 53,
        "creditedYards": 23,
        "rawYards": 23,
        "bounds": "IN_BOUNDS",
        "lineToGainX": 37,
        "postPossession": 0,
        "postOwnSpot": 53,
        "formation": null,
        "direction": null,
        "airYards": null,
        "catchSpot": null,
        "finishMechanism": null,
        "category": "COMPLETE",
        "ruling": null,
        "down": 2,
        "distance": 7,
        "points": 0,
        "scoringTeam": null,
        "preResolutionScore": [
          14,
          14
        ],
        "scoreAfter": [
          14,
          14
        ]
      },
      "annotation": {
        "status": "ILLUSTRATIVE",
        "selected": {
          "familyId": "F6",
          "variantId": "F6-V1",
          "formation": "SHOTGUN_EXAMPLE",
          "kind": "PASS",
          "lane": "RIGHT",
          "depth": "DEEP",
          "finish": "IN_BOUNDS",
          "finishSide": null,
          "geometry": {
            "start": {
              "x": 30,
              "y": 0.5
            },
            "control": {
              "x": 47.480000000000004,
              "y": 0.75
            },
            "end": {
              "x": 53,
              "y": 0.75
            },
            "coordinateType": "SCHEMATIC"
          },
          "classification": "ILLUSTRATIVE_NOT_OBSERVED",
          "narration": "Shotgun example · pass concept · deep · right"
        },
        "alternatives": [
          {
            "familyId": "F1",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "PASS",
            "depth": "SHALLOW",
            "lane": "LEFT",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · pass concept · shallow · left",
            "variants": [
              {
                "variantId": "F1-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 36.9,
                    "y": 0.25
                  },
                  "end": {
                    "x": 53,
                    "y": 0.25
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F2",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "PASS",
            "depth": "SHALLOW",
            "lane": "MIDDLE",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · pass concept · shallow · middle",
            "variants": [
              {
                "variantId": "F2-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 36.9,
                    "y": 0.445
                  },
                  "end": {
                    "x": 53,
                    "y": 0.5
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F3",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "PASS",
            "depth": "SHALLOW",
            "lane": "RIGHT",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · pass concept · shallow · right",
            "variants": [
              {
                "variantId": "F3-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 36.9,
                    "y": 0.75
                  },
                  "end": {
                    "x": 53,
                    "y": 0.75
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F4",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "PASS",
            "depth": "DEEP",
            "lane": "LEFT",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · pass concept · deep · left",
            "variants": [
              {
                "variantId": "F4-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 47.480000000000004,
                    "y": 0.25
                  },
                  "end": {
                    "x": 53,
                    "y": 0.25
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F5",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "PASS",
            "depth": "DEEP",
            "lane": "MIDDLE",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · pass concept · deep · middle",
            "variants": [
              {
                "variantId": "F5-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 47.480000000000004,
                    "y": 0.555
                  },
                  "end": {
                    "x": 53,
                    "y": 0.5
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F6",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "PASS",
            "depth": "DEEP",
            "lane": "RIGHT",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · pass concept · deep · right",
            "variants": [
              {
                "variantId": "F6-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 47.480000000000004,
                    "y": 0.75
                  },
                  "end": {
                    "x": 53,
                    "y": 0.75
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          }
        ],
        "notice": "Illustrative reconstruction only; formation, lane, pass concept and sideline are not recorded or observed. The source-confirmed outcome is unchanged."
      }
    }
  },
  {
    "label": "Pass +23 | out of bounds",
    "projection": {
      "version": "GC-NCG-RECONSTRUCTION-1",
      "source": {
        "releaseId": "5.0.9_NCG",
        "sessionId": "qa-review",
        "gameId": "NCG-QA-RECONSTRUCTION",
        "runId": "qa-fixture-run",
        "sourceHistoryIndex": 3,
        "sourceGl": 8000,
        "frameSequence": 4,
        "sourceRevision": 4,
        "evidenceDigest": "842e5709f004369f7b63d743816136435948a3211c4959c3fad4c4387b37f5ec",
        "annotationId": "16598507880d90812b8c7247ca2803447d5d6be2e2842d3a79dc8ff6a722659b"
      },
      "confirmed": {
        "description": "Pass complete for 23 yards out of bounds",
        "team": 1,
        "period": "4",
        "clock": 402,
        "preSpot": 30,
        "preX": 70,
        "endpoint": 53,
        "endX": 47,
        "creditedYards": 23,
        "rawYards": 23,
        "bounds": "OUT_OF_BOUNDS",
        "lineToGainX": 63,
        "postPossession": 1,
        "postOwnSpot": 53,
        "formation": null,
        "direction": null,
        "airYards": null,
        "catchSpot": null,
        "finishMechanism": null,
        "category": "COMPLETE",
        "ruling": null,
        "down": 2,
        "distance": 7,
        "points": 0,
        "scoringTeam": null,
        "preResolutionScore": [
          14,
          14
        ],
        "scoreAfter": [
          14,
          14
        ]
      },
      "annotation": {
        "status": "ILLUSTRATIVE",
        "selected": {
          "familyId": "F2",
          "variantId": "F2-V1",
          "formation": "SHOTGUN_EXAMPLE",
          "kind": "PASS",
          "lane": "MIDDLE",
          "depth": "SHALLOW",
          "finish": "OUT_OF_BOUNDS",
          "finishSide": "LEFT_SIDELINE",
          "geometry": {
            "start": {
              "x": 70,
              "y": 0.5
            },
            "control": {
              "x": 63.1,
              "y": 0.555
            },
            "end": {
              "x": 47,
              "y": 1
            },
            "coordinateType": "SCHEMATIC"
          },
          "classification": "ILLUSTRATIVE_NOT_OBSERVED",
          "narration": "Shotgun example · pass concept · shallow · middle · illustrated left sideline"
        },
        "alternatives": [
          {
            "familyId": "F1",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "PASS",
            "depth": "SHALLOW",
            "lane": "LEFT",
            "finish": "OUT_OF_BOUNDS",
            "possibleFinishSides": [
              "LEFT_SIDELINE",
              "RIGHT_SIDELINE"
            ],
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · pass concept · shallow · left",
            "variants": [
              {
                "variantId": "F1-V1",
                "finishSide": "LEFT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 70,
                    "y": 0.5
                  },
                  "control": {
                    "x": 63.1,
                    "y": 0.75
                  },
                  "end": {
                    "x": 47,
                    "y": 1
                  },
                  "coordinateType": "SCHEMATIC"
                }
              },
              {
                "variantId": "F1-V2",
                "finishSide": "RIGHT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 70,
                    "y": 0.5
                  },
                  "control": {
                    "x": 63.1,
                    "y": 0.75
                  },
                  "end": {
                    "x": 47,
                    "y": 0
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F2",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "PASS",
            "depth": "SHALLOW",
            "lane": "MIDDLE",
            "finish": "OUT_OF_BOUNDS",
            "possibleFinishSides": [
              "LEFT_SIDELINE",
              "RIGHT_SIDELINE"
            ],
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · pass concept · shallow · middle",
            "variants": [
              {
                "variantId": "F2-V1",
                "finishSide": "LEFT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 70,
                    "y": 0.5
                  },
                  "control": {
                    "x": 63.1,
                    "y": 0.555
                  },
                  "end": {
                    "x": 47,
                    "y": 1
                  },
                  "coordinateType": "SCHEMATIC"
                }
              },
              {
                "variantId": "F2-V2",
                "finishSide": "RIGHT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 70,
                    "y": 0.5
                  },
                  "control": {
                    "x": 63.1,
                    "y": 0.555
                  },
                  "end": {
                    "x": 47,
                    "y": 0
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F3",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "PASS",
            "depth": "SHALLOW",
            "lane": "RIGHT",
            "finish": "OUT_OF_BOUNDS",
            "possibleFinishSides": [
              "LEFT_SIDELINE",
              "RIGHT_SIDELINE"
            ],
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · pass concept · shallow · right",
            "variants": [
              {
                "variantId": "F3-V1",
                "finishSide": "LEFT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 70,
                    "y": 0.5
                  },
                  "control": {
                    "x": 63.1,
                    "y": 0.25
                  },
                  "end": {
                    "x": 47,
                    "y": 1
                  },
                  "coordinateType": "SCHEMATIC"
                }
              },
              {
                "variantId": "F3-V2",
                "finishSide": "RIGHT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 70,
                    "y": 0.5
                  },
                  "control": {
                    "x": 63.1,
                    "y": 0.25
                  },
                  "end": {
                    "x": 47,
                    "y": 0
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F4",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "PASS",
            "depth": "DEEP",
            "lane": "LEFT",
            "finish": "OUT_OF_BOUNDS",
            "possibleFinishSides": [
              "LEFT_SIDELINE",
              "RIGHT_SIDELINE"
            ],
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · pass concept · deep · left",
            "variants": [
              {
                "variantId": "F4-V1",
                "finishSide": "LEFT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 70,
                    "y": 0.5
                  },
                  "control": {
                    "x": 52.519999999999996,
                    "y": 0.75
                  },
                  "end": {
                    "x": 47,
                    "y": 1
                  },
                  "coordinateType": "SCHEMATIC"
                }
              },
              {
                "variantId": "F4-V2",
                "finishSide": "RIGHT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 70,
                    "y": 0.5
                  },
                  "control": {
                    "x": 52.519999999999996,
                    "y": 0.75
                  },
                  "end": {
                    "x": 47,
                    "y": 0
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F5",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "PASS",
            "depth": "DEEP",
            "lane": "MIDDLE",
            "finish": "OUT_OF_BOUNDS",
            "possibleFinishSides": [
              "LEFT_SIDELINE",
              "RIGHT_SIDELINE"
            ],
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · pass concept · deep · middle",
            "variants": [
              {
                "variantId": "F5-V1",
                "finishSide": "LEFT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 70,
                    "y": 0.5
                  },
                  "control": {
                    "x": 52.519999999999996,
                    "y": 0.445
                  },
                  "end": {
                    "x": 47,
                    "y": 1
                  },
                  "coordinateType": "SCHEMATIC"
                }
              },
              {
                "variantId": "F5-V2",
                "finishSide": "RIGHT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 70,
                    "y": 0.5
                  },
                  "control": {
                    "x": 52.519999999999996,
                    "y": 0.445
                  },
                  "end": {
                    "x": 47,
                    "y": 0
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F6",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "PASS",
            "depth": "DEEP",
            "lane": "RIGHT",
            "finish": "OUT_OF_BOUNDS",
            "possibleFinishSides": [
              "LEFT_SIDELINE",
              "RIGHT_SIDELINE"
            ],
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · pass concept · deep · right",
            "variants": [
              {
                "variantId": "F6-V1",
                "finishSide": "LEFT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 70,
                    "y": 0.5
                  },
                  "control": {
                    "x": 52.519999999999996,
                    "y": 0.25
                  },
                  "end": {
                    "x": 47,
                    "y": 1
                  },
                  "coordinateType": "SCHEMATIC"
                }
              },
              {
                "variantId": "F6-V2",
                "finishSide": "RIGHT_SIDELINE",
                "geometry": {
                  "start": {
                    "x": 70,
                    "y": 0.5
                  },
                  "control": {
                    "x": 52.519999999999996,
                    "y": 0.25
                  },
                  "end": {
                    "x": 47,
                    "y": 0
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          }
        ],
        "notice": "Illustrative reconstruction only; formation, lane, pass concept and sideline are not recorded or observed. The source-confirmed outcome is unchanged."
      }
    }
  },
  {
    "label": "Run −4 | loss",
    "projection": {
      "version": "GC-NCG-RECONSTRUCTION-1",
      "source": {
        "releaseId": "5.0.9_NCG",
        "sessionId": "qa-review",
        "gameId": "NCG-QA-RECONSTRUCTION",
        "runId": "qa-fixture-run",
        "sourceHistoryIndex": 4,
        "sourceGl": 8000,
        "frameSequence": 5,
        "sourceRevision": 5,
        "evidenceDigest": "10725f5451470f2e3293ad6cdbe4e29fa1a0997dddc516fd2dccc7c6beff7257",
        "annotationId": "e244e32a96014cdc7dc579096167074fc65f071a7be3ab8d124d9ec841609f78"
      },
      "confirmed": {
        "description": "Run for -4 yards in bounds",
        "team": 0,
        "period": "4",
        "clock": 402,
        "preSpot": 30,
        "preX": 30,
        "endpoint": 26,
        "endX": 26,
        "creditedYards": -4,
        "rawYards": -4,
        "bounds": "IN_BOUNDS",
        "lineToGainX": 37,
        "postPossession": 0,
        "postOwnSpot": 26,
        "formation": null,
        "direction": null,
        "airYards": null,
        "catchSpot": null,
        "finishMechanism": null,
        "category": "RUN",
        "ruling": null,
        "down": 2,
        "distance": 7,
        "points": 0,
        "scoringTeam": null,
        "preResolutionScore": [
          14,
          14
        ],
        "scoreAfter": [
          14,
          14
        ]
      },
      "annotation": {
        "status": "ILLUSTRATIVE",
        "selected": {
          "familyId": "F1",
          "variantId": "F1-V1",
          "formation": "SHOTGUN_EXAMPLE",
          "kind": "RUN",
          "lane": "LEFT",
          "depth": null,
          "finish": "IN_BOUNDS",
          "finishSide": null,
          "geometry": {
            "start": {
              "x": 30,
              "y": 0.5
            },
            "control": {
              "x": 28,
              "y": 0.25
            },
            "end": {
              "x": 26,
              "y": 0.25
            },
            "coordinateType": "SCHEMATIC"
          },
          "classification": "ILLUSTRATIVE_NOT_OBSERVED",
          "narration": "Shotgun example · run · left"
        },
        "alternatives": [
          {
            "familyId": "F1",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "RUN",
            "lane": "LEFT",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · run · left",
            "variants": [
              {
                "variantId": "F1-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 28,
                    "y": 0.25
                  },
                  "end": {
                    "x": 26,
                    "y": 0.25
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F2",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "RUN",
            "lane": "CENTER",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · run · center",
            "variants": [
              {
                "variantId": "F2-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 28,
                    "y": 0.5
                  },
                  "end": {
                    "x": 26,
                    "y": 0.5
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F3",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "RUN",
            "lane": "RIGHT",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · run · right",
            "variants": [
              {
                "variantId": "F3-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 30,
                    "y": 0.5
                  },
                  "control": {
                    "x": 28,
                    "y": 0.75
                  },
                  "end": {
                    "x": 26,
                    "y": 0.75
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          }
        ],
        "notice": "Illustrative reconstruction only; formation, lane, pass concept and sideline are not recorded or observed. The source-confirmed outcome is unchanged."
      }
    }
  },
  {
    "label": "Run 0 | no gain",
    "projection": {
      "version": "GC-NCG-RECONSTRUCTION-1",
      "source": {
        "releaseId": "5.0.9_NCG",
        "sessionId": "qa-review",
        "gameId": "NCG-QA-RECONSTRUCTION",
        "runId": "qa-fixture-run",
        "sourceHistoryIndex": 5,
        "sourceGl": 8000,
        "frameSequence": 6,
        "sourceRevision": 6,
        "evidenceDigest": "379fb5a4a35e446ee6075038ae49552d350cfd51ffba4b199f1d2ff84697e8a0",
        "annotationId": "f7de7a7eba2da900cc36da8c5d36b5d6b64660dcff19452bbf54a8749118f07c"
      },
      "confirmed": {
        "description": "Run for 0 yards in bounds",
        "team": 0,
        "period": "4",
        "clock": 402,
        "preSpot": 30,
        "preX": 30,
        "endpoint": 30,
        "endX": 30,
        "creditedYards": 0,
        "rawYards": 0,
        "bounds": "IN_BOUNDS",
        "lineToGainX": 37,
        "postPossession": 0,
        "postOwnSpot": 30,
        "formation": null,
        "direction": null,
        "airYards": null,
        "catchSpot": null,
        "finishMechanism": null,
        "category": "RUN",
        "ruling": null,
        "down": 2,
        "distance": 7,
        "points": 0,
        "scoringTeam": null,
        "preResolutionScore": [
          14,
          14
        ],
        "scoreAfter": [
          14,
          14
        ]
      },
      "annotation": {
        "status": "CONFIRMED_ONLY",
        "selected": null,
        "alternatives": [],
        "notice": "No supported illustrative route; showing confirmed outcome only."
      }
    }
  },
  {
    "label": "Incomplete pass",
    "projection": {
      "version": "GC-NCG-RECONSTRUCTION-1",
      "source": {
        "releaseId": "5.0.9_NCG",
        "sessionId": "qa-review",
        "gameId": "NCG-QA-RECONSTRUCTION",
        "runId": "qa-fixture-run",
        "sourceHistoryIndex": 6,
        "sourceGl": 8000,
        "frameSequence": 7,
        "sourceRevision": 7,
        "evidenceDigest": "660400c02a5dfd62e1ca8a96b52f1b1f738770bc53d1d0d876e69c71f23e0ac9",
        "annotationId": "ca799746736b575059b5335af74819c463eb972c894e8229a3017c995f8f2f43"
      },
      "confirmed": {
        "description": "Incomplete pass",
        "team": 0,
        "period": "4",
        "clock": 402,
        "preSpot": 30,
        "preX": 30,
        "endpoint": 30,
        "endX": 30,
        "creditedYards": 0,
        "rawYards": 0,
        "bounds": null,
        "lineToGainX": 37,
        "postPossession": 0,
        "postOwnSpot": 30,
        "formation": null,
        "direction": null,
        "airYards": null,
        "catchSpot": null,
        "finishMechanism": null,
        "category": "INCOMPLETE",
        "ruling": null,
        "down": 2,
        "distance": 7,
        "points": 0,
        "scoringTeam": null,
        "preResolutionScore": [
          14,
          14
        ],
        "scoreAfter": [
          14,
          14
        ]
      },
      "annotation": {
        "status": "CONFIRMED_ONLY",
        "selected": null,
        "alternatives": [],
        "notice": "No supported illustrative route; showing confirmed outcome only."
      }
    }
  },
  {
    "label": "Sack −7",
    "projection": {
      "version": "GC-NCG-RECONSTRUCTION-1",
      "source": {
        "releaseId": "5.0.9_NCG",
        "sessionId": "qa-review",
        "gameId": "NCG-QA-RECONSTRUCTION",
        "runId": "qa-fixture-run",
        "sourceHistoryIndex": 7,
        "sourceGl": 8000,
        "frameSequence": 8,
        "sourceRevision": 8,
        "evidenceDigest": "ceae449940b9565612dc3219dfeaa04bfc37aadadd2523965c57ab5e223fc29a",
        "annotationId": "4bf9f00e418078725f2654953ee19ff824159ebbe223ed12b95188da9e248561"
      },
      "confirmed": {
        "description": "Sack for 7-yard loss",
        "team": 0,
        "period": "4",
        "clock": 402,
        "preSpot": 30,
        "preX": 30,
        "endpoint": 23,
        "endX": 23,
        "creditedYards": -7,
        "rawYards": -7,
        "bounds": null,
        "lineToGainX": 37,
        "postPossession": 0,
        "postOwnSpot": 23,
        "formation": null,
        "direction": null,
        "airYards": null,
        "catchSpot": null,
        "finishMechanism": null,
        "category": "SACK",
        "ruling": null,
        "down": 2,
        "distance": 7,
        "points": 0,
        "scoringTeam": null,
        "preResolutionScore": [
          14,
          14
        ],
        "scoreAfter": [
          14,
          14
        ]
      },
      "annotation": {
        "status": "CONFIRMED_ONLY",
        "selected": null,
        "alternatives": [],
        "notice": "No supported illustrative route; showing confirmed outcome only."
      }
    }
  },
  {
    "label": "Interception",
    "projection": {
      "version": "GC-NCG-RECONSTRUCTION-1",
      "source": {
        "releaseId": "5.0.9_NCG",
        "sessionId": "qa-review",
        "gameId": "NCG-QA-RECONSTRUCTION",
        "runId": "qa-fixture-run",
        "sourceHistoryIndex": 8,
        "sourceGl": 8000,
        "frameSequence": 9,
        "sourceRevision": 9,
        "evidenceDigest": "75f1327400c9652e2300a363c9ccfa24c01723c6ad7e4a6c35e634a55474f255",
        "annotationId": "dc829df036920a0e3a8ff22ff3fc288695ba614e153b78aeadc94c5dd454a85f"
      },
      "confirmed": {
        "description": "Pass intercepted",
        "team": 0,
        "period": "4",
        "clock": 402,
        "preSpot": 30,
        "preX": 30,
        "endpoint": null,
        "endX": null,
        "creditedYards": 0,
        "rawYards": 0,
        "bounds": null,
        "lineToGainX": 37,
        "postPossession": 1,
        "postOwnSpot": 70,
        "formation": null,
        "direction": null,
        "airYards": null,
        "catchSpot": null,
        "finishMechanism": null,
        "category": "INTERCEPTION",
        "ruling": null,
        "down": 2,
        "distance": 7,
        "points": 0,
        "scoringTeam": null,
        "preResolutionScore": [
          14,
          14
        ],
        "scoreAfter": [
          14,
          14
        ]
      },
      "annotation": {
        "status": "CONFIRMED_ONLY",
        "selected": null,
        "alternatives": [],
        "notice": "No supported illustrative route; showing confirmed outcome only."
      }
    }
  },
  {
    "label": "Field goal | good",
    "projection": {
      "version": "GC-NCG-RECONSTRUCTION-1",
      "source": {
        "releaseId": "5.0.9_NCG",
        "sessionId": "qa-review",
        "gameId": "NCG-QA-RECONSTRUCTION",
        "runId": "qa-fixture-run",
        "sourceHistoryIndex": 9,
        "sourceGl": 8000,
        "frameSequence": 10,
        "sourceRevision": 10,
        "evidenceDigest": "f924ad2fd829b75ff1f61f1bba35e02a6c5bc44e69d68229825d9ecdbd3fa999",
        "annotationId": "1f43061edf4386299df6c46223aba753e9088916bd7dbcffb0462d424a4f8978"
      },
      "confirmed": {
        "description": "47-yard field goal GOOD",
        "team": 0,
        "period": "4",
        "clock": 402,
        "preSpot": 70,
        "preX": 70,
        "endpoint": null,
        "endX": null,
        "creditedYards": null,
        "rawYards": 0,
        "bounds": null,
        "lineToGainX": 77,
        "postPossession": 1,
        "postOwnSpot": 25,
        "formation": null,
        "direction": null,
        "airYards": null,
        "catchSpot": null,
        "finishMechanism": null,
        "category": "FIELD_GOAL",
        "ruling": null,
        "down": 2,
        "distance": 7,
        "points": 3,
        "scoringTeam": 0,
        "preResolutionScore": [
          14,
          14
        ],
        "scoreAfter": [
          17,
          14
        ]
      },
      "annotation": {
        "status": "CONFIRMED_ONLY",
        "selected": null,
        "alternatives": [],
        "notice": "No supported illustrative route; showing confirmed outcome only."
      }
    }
  },
  {
    "label": "Run | goal-line score",
    "projection": {
      "version": "GC-NCG-RECONSTRUCTION-1",
      "source": {
        "releaseId": "5.0.9_NCG",
        "sessionId": "qa-review",
        "gameId": "NCG-QA-RECONSTRUCTION",
        "runId": "qa-fixture-run",
        "sourceHistoryIndex": 10,
        "sourceGl": 8000,
        "frameSequence": 11,
        "sourceRevision": 11,
        "evidenceDigest": "a9990d71c14dd142f3f9722adae62cc155f188559f2806a526b2c8b10c6e22c5",
        "annotationId": "c1d41e787f0e72918e1b4c2debb515a6701b2ad319e8618f9da52c97e589f7a4"
      },
      "confirmed": {
        "description": "TOUCHDOWN · Run for 8 yards in bounds",
        "team": 0,
        "period": "4",
        "clock": 402,
        "preSpot": 96,
        "preX": 96,
        "endpoint": 100,
        "endX": 100,
        "creditedYards": 4,
        "rawYards": 8,
        "bounds": "IN_BOUNDS",
        "lineToGainX": 100,
        "postPossession": 1,
        "postOwnSpot": 25,
        "formation": null,
        "direction": null,
        "airYards": null,
        "catchSpot": null,
        "finishMechanism": null,
        "category": "RUN",
        "ruling": null,
        "down": 2,
        "distance": 7,
        "points": 7,
        "scoringTeam": 0,
        "preResolutionScore": [
          14,
          14
        ],
        "scoreAfter": [
          21,
          14
        ]
      },
      "annotation": {
        "status": "ILLUSTRATIVE",
        "selected": {
          "familyId": "F1",
          "variantId": "F1-V1",
          "formation": "SHOTGUN_EXAMPLE",
          "kind": "RUN",
          "lane": "LEFT",
          "depth": null,
          "finish": "IN_BOUNDS",
          "finishSide": null,
          "geometry": {
            "start": {
              "x": 96,
              "y": 0.5
            },
            "control": {
              "x": 98,
              "y": 0.25
            },
            "end": {
              "x": 100,
              "y": 0.25
            },
            "coordinateType": "SCHEMATIC"
          },
          "classification": "ILLUSTRATIVE_NOT_OBSERVED",
          "narration": "Shotgun example · run · left"
        },
        "alternatives": [
          {
            "familyId": "F1",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "RUN",
            "lane": "LEFT",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · run · left",
            "variants": [
              {
                "variantId": "F1-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 96,
                    "y": 0.5
                  },
                  "control": {
                    "x": 98,
                    "y": 0.25
                  },
                  "end": {
                    "x": 100,
                    "y": 0.25
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F2",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "RUN",
            "lane": "CENTER",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · run · center",
            "variants": [
              {
                "variantId": "F2-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 96,
                    "y": 0.5
                  },
                  "control": {
                    "x": 98,
                    "y": 0.5
                  },
                  "end": {
                    "x": 100,
                    "y": 0.5
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          },
          {
            "familyId": "F3",
            "formation": "SHOTGUN_EXAMPLE",
            "kind": "RUN",
            "lane": "RIGHT",
            "finish": "IN_BOUNDS",
            "possibleFinishSides": null,
            "classification": "SCHEMATIC_NOT_OBSERVED",
            "description": "Shotgun example · run · right",
            "variants": [
              {
                "variantId": "F3-V1",
                "finishSide": null,
                "geometry": {
                  "start": {
                    "x": 96,
                    "y": 0.5
                  },
                  "control": {
                    "x": 98,
                    "y": 0.75
                  },
                  "end": {
                    "x": 100,
                    "y": 0.75
                  },
                  "coordinateType": "SCHEMATIC"
                }
              }
            ]
          }
        ],
        "notice": "Illustrative reconstruction only; formation, lane, pass concept and sideline are not recorded or observed. The source-confirmed outcome is unchanged."
      }
    }
  },
  {
    "label": "OT two-point try",
    "projection": {
      "version": "GC-NCG-RECONSTRUCTION-1",
      "source": {
        "releaseId": "5.0.9_NCG",
        "sessionId": "qa-review",
        "gameId": "NCG-QA-RECONSTRUCTION",
        "runId": "qa-fixture-run",
        "sourceHistoryIndex": 11,
        "sourceGl": 8000,
        "frameSequence": 12,
        "sourceRevision": 12,
        "evidenceDigest": "f345947b840622ee28a5074d3640054295fafe327f2cbe63e3d0883ded7f89e1",
        "annotationId": "61cb20fc0bdcd62bcbcd2f79ad1324298ebc0ef7ab8ec178b98ac8807d82db89"
      },
      "confirmed": {
        "description": "Two-point try · Run for 3 yards in bounds · GOOD",
        "team": 0,
        "period": "2OT",
        "clock": 0,
        "preSpot": 97,
        "preX": 97,
        "endpoint": null,
        "endX": null,
        "creditedYards": null,
        "rawYards": 3,
        "bounds": "IN_BOUNDS",
        "lineToGainX": 100,
        "postPossession": 1,
        "postOwnSpot": 75,
        "formation": null,
        "direction": null,
        "airYards": null,
        "catchSpot": null,
        "finishMechanism": null,
        "category": "TWO_POINT_TRY",
        "ruling": "TWO_POINT_TRY",
        "down": 2,
        "distance": 7,
        "points": 2,
        "scoringTeam": 0,
        "preResolutionScore": [
          14,
          14
        ],
        "scoreAfter": [
          16,
          14
        ]
      },
      "annotation": {
        "status": "CONFIRMED_ONLY",
        "selected": null,
        "alternatives": [],
        "notice": "No supported illustrative route; showing confirmed outcome only."
      }
    }
  }
];
