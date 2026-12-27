# Third-party material

Calco's own code is MIT (see LICENSE). It ships or loads the following.

| What | Where | From | License |
| --- | --- | --- | --- |
| NAM A2 captures whose names end in `-lo` or `-hi`, renamed | `public/models` | [guitarlum/VoLum](https://github.com/guitarlum/VoLum) `rigs/`, amp profiles by Lum, at commit fa43547 | MIT, below |
| The other NAM A2 captures, cabinet and reverb impulse responses, dry guitar riffs | `public/models`, `public/irs`, `public/riffs`, and the guitar in `public/demo` | [tone-3000/nam-wasm](https://github.com/tone-3000/nam-wasm) `library/` | MIT, below |
| NAM engine (`nam-worklet.js`, `nam-engine.wasm`) | `public/engine` | [neural-amp-modeler-wasm](https://github.com/tone-3000/nam-wasm) 4.1.0 | MIT, below |
| HTDemucs 6-source weights, ONNX export | downloaded at run time | [Andremi/audioweb-models](https://huggingface.co/Andremi/audioweb-models), from [Demucs](https://github.com/facebookresearch/demucs) by Meta | MIT |
| ONNX Runtime Web | bundled | [microsoft/onnxruntime](https://github.com/microsoft/onnxruntime) | MIT |
| Preact | bundled | [preactjs/preact](https://github.com/preactjs/preact) | MIT |
| Anybody, Atkinson Hyperlegible Next, Covered By Your Grace | bundled | [Fontsource](https://fontsource.org) | OFL 1.1 |

The TONE3000 logo belongs to TONE3000. Amplifier and speaker names are trademarks
of their owners, used only to say what was captured. Calco is not affiliated with
or endorsed by any of them.

The two licenses below share one text and differ in the copyright notice.

## VoLum

```
Copyright (c) 2024-2026 Steffen Dangmann and VoLum contributors
Portions copyright (c) 2022-2025 Steven Atkinson and contributors
```

## nam-wasm, and the license text for both

```
MIT License

Copyright (c) 2026 TONE3000

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
