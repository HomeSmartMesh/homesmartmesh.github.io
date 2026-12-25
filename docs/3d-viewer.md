# 3D viewer

![A model is exported, reduced and shown only when the visitor asks for it](diagrams/model-pipeline.svg)

A page with a model first shows a normal picture. The viewer and the model load only when the visitor
asks for them, so the page stays fast on a phone.

## What it should do

| Function | Useful for | Needs |
| --- | --- | --- |
| Turn and zoom | Every model | Nothing special |
| Fixed views | Comparing front, side and top | Up direction set correctly |
| Take apart | Housings and multi-part prints | One named object per part |
| Compare with a photo | Models that were printed and finished | A photo from a similar angle |
| Colour | Prints that exist in several colours | Nothing special |

## Models that exist today

They are in the repository [HomeSmartMesh/models](https://github.com/HomeSmartMesh/models).

| Model | Size | Ready? |
| --- | --- | --- |
| House | 54 KB | Yes, 5 named parts |
| ESP32 remote | 39 KB | Yes, 2 named parts |
| SensorTag holder | 73 KB | Yes |
| Wall switch | 169 KB | Yes |
| Double wall switch | 287 KB | Yes |
| PC platform, TRTL flower | 1.2 and 1.3 MB | After reducing |
| Pen holder, cells circle | 2.4 and 4.2 MB | After reducing |
| Handbag hanger, giraffe | 5.7 MB each | After reducing |

The first four are used in the mocks. They have no colours, so the mocks add them.

## Open point

The NFC Whale is the first lead project, but no model of it was found in that repository. It would be the
best model to show.
