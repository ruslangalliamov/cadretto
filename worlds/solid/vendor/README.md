# The 3D libraries

`three-path-tracer.min.js` is one local ES module, so a video renders without the network. It holds all of three.js and these classes of three-gpu-pathtracer: `WebGLPathTracer`, `PhysicalSpotLight`, `ShapedAreaLight`, `PhysicalCamera`, `DenoiseMaterial`, and `GradientEquirectTexture`.

| Library | Version | License |
|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) | 0.180.0 | MIT, `three.LICENSE.txt` |
| [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) | 0.0.24 | MIT, `three-gpu-pathtracer.LICENSE.txt` |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | 0.9.5 | MIT, `three-mesh-bvh.LICENSE.txt` |
| glslSmartDeNoise, a shader inside `DenoiseMaterial` | | BSD 2-Clause, `glslSmartDeNoise.LICENSE.txt` |

## How the file is built

With esbuild 0.25.12: `--bundle --format=esm --minify --target=es2020`. The source is the `source/` folder of the [path-traced-3d example](https://github.com/heygen-com/hyperframes/tree/main/registry/examples/path-traced-3d/source) of HyperFrames, the video engine: `npm ci && npm run build` there makes it. The same versions make the same file, with this SHA-256:

`a247cb7f88eff8b1d423a2892e5ca27c7d03d83939fe0ca6fa9a11c7f9f21fc9`
