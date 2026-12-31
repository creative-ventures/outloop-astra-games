# Attribution

Outloop © 2026 Creative Ventures L.L.C-FZ · Trade License No. 2539819.01

Meydan Grandstand, 6th floor, Meydan Road, Nad Al Sheba, Dubai, United Arab Emirates

The [MIT License](LICENSE) covers Outloop’s original code and documentation.
Third-party materials retain their own terms.

## Anatomical models

The models are adapted works. Anyone who displays or redistributes them must
keep these credits.

## Credit line

> Anatomy: BodyParts3D © The Database Center for Life Science (CC BY 4.0);
> female organs: Human Reference Atlas 3D Reference Organs, HuBMAP (CC BY 4.0);
> female body: MakeHuman (CC0). Modified by open-anatomy-3d
> (https://github.com/MervinR07/open-anatomy-3d), CC BY 4.0.

The `open-anatomy-3d` package exports this as `ATTRIBUTION`.

## Sources

### BodyParts3D 4.0 — both models

© The Database Center for Life Science (DBCLS), licensed under
**Creative Commons Attribution 4.0 International (CC BY 4.0)**.
Source: https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/
(`isa_BP3D_4.0_obj_99`, `partof_BP3D_4.0_obj_99`, `*_element_parts.txt`).

The dataset README (2025-02-27) states CC BY 4.0. The headers inside the 2013
OBJ files still carry the older "CC BY-SA 2.1 Japan" notice; the current
published terms are the ones applied here.

### Human Reference Atlas — 3D Reference Organ Set, united female v1.10 — female model

HuBMAP / Cyberinfrastructure for Network Science Center, Indiana University,
licensed under **CC BY 4.0**.
Source: https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.10/
Used for the female-specific organs: breast (mammary glandular) tissue,
uterus, ovaries, fallopian tubes and vagina.

### MakeHuman — female model

hm08 base mesh, female targets and default rig/weights, **CC0 1.0**
(https://github.com/makehumancommunity/makehuman). Used for the female skin
surface. No attribution is required; credited for transparency.

## What was changed

The [open-anatomy-3d project](https://github.com/MervinR07/open-anatomy-3d) prepared the models as follows.

- **Male model:** about 2,200 BodyParts3D meshes classified into 128 named
  structures by FMA part-of membership and English name; cavities, hair and
  a few tiny ligaments dropped. Each structure's meshes were merged and
  decimated with meshoptimizer (about 6.4M → 1.0M triangles), converted from
  millimetres/Z-up to metres/Y-up, then quantized and compressed with
  `EXT_meshopt_compression`.
- **Joint hotspots** (shoulder, elbow, wrist, hip, knee, ankle) are not
  meshes; their centres are computed from the adjoining bone ends and stored
  in the catalog.
- **Female model:** an average young adult MakeHuman female body, posed into
  the same relaxed anatomical pose as the male model and subdivided; the
  BodyParts3D anatomy fitted into it with a thin-plate-spline warp driven by
  about 600 matched landmarks; male-only structures dropped and the HRA female
  organs added (extracted, decimated and compressed).

## Layers

The male model was simplified, regrouped, recolored and converted into packed
geometry for this viewer. These model adaptations retain the [CC BY 4.0
licence](https://creativecommons.org/licenses/by/4.0/). The flow animation is
illustrative. This model is for visualization only.

Coastlines, the simplified globe and highlighted country outlines use [Natural Earth](https://www.naturalearthdata.com/) public-domain
data from [world-atlas](https://github.com/topojson/world-atlas), simplified and
projected onto the model.

## Three.js

The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

## world-atlas

Copyright 2013-2019 Michael Bostock

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.

## GitHub

The repository link uses the white Invertocat from [GitHub’s official logo kit](https://brand.github.com/foundations/logo). GitHub and the Invertocat are trademarks of GitHub, Inc.

## Local fonts

[Science Gothic](https://fonts.google.com/specimen/Science+Gothic) and [Onest](https://fonts.google.com/specimen/Onest) come from Google Fonts. The local Latin and Cyrillic files include the [Science Gothic license](fonts/sciencegothic-OFL.txt) and the [Onest license](fonts/onest-OFL.txt).
