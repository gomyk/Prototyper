# 우물가 아트 방향

## 사용자 선택 · 깔끔하고 귀여운 도트풍

정돈된 실루엣과 작은 도트 캐릭터가 보이는 두 번째 비교 시안을 작업 기준으로 삼는다. 건물은 기울어진 지붕과 선명한 출입구, 마을은 밝은 돌길과 단순한 그림자로 읽히게 한다. 2D 쿼터뷰를 유지하며, 지형보다 캐릭터 실루엣을 먼저 알아볼 수 있도록 명도 차를 둔다. 색을 찾기 전 세계는 회색 단계로 그린다. 복원된 이끼의 초록과 퀘스트 표식의 노랑은 작업 목적이 다른 색으로 구분한다.

![채택한 도트풍 우물가](art-candidates/village-02-pixel.png)

## 91 회차 · 아이템 아이콘 두 팔레트

ImageGen으로 두 시트에 보급 장비, 재료, 물약, 무기와 상점 장비의 실루엣을 각각 그렸다. 인벤토리에서 최대 48px였을 때도 털가죽, 송곳니, 뿔, 금속·나무 전리품을 순서 없이 구별할 수 있게 한다. 실사용 에셋 `src/art/items-gray.png`와 `src/art/items-restored.png`는 각 48px 셀을 4×6으로 배치했다. 한 원본의 스프라이트 좌표와 알파를 공유하고 색상만 변환해 복원 전후 모양이 바뀌지 않는다. 첫 우물 복원을 가방, 장비 창, 상점, 대장간의 팔레트 기준으로 삼는다.

## 03 회차 · 실제 플레이 장면

선택한 도트 시안에서 형태와 명도, 인물 비율을 가져와 **우물 광장과 첫 사냥터를 연결하는 실제 플레이용 지도**를 제작했다. 출입구와 성문을 그림과 월드 좌표에서 맞추고, 포석이 성문 바깥 흙길로 자연스럽게 이어지도록 했다. 직업 선택 화면도 같은 월드 그림을 사용한다.

| 에셋 | 실제 적용 |
| --- | --- |
| [연결 지형](../src/art/wellside-meadow.png) | 1639×960 환경 원본을 1536×900 월드에 등록했다. 작업대의 도구, 우물의 석재, 열린 문짝, 들판의 돌과 나무가 배치 기준이다. |
| [마을 인물](../src/art/village-people.png) | 직업 여섯 개와 우물지기·훈련관의 투명 스프라이트. |
| [들판 생물](../src/art/meadow-creatures.png) | 들짐승, 멧돼지, 회색뿔 우두머리, 훈련 골렘의 투명 스프라이트. |

이미지의 픽셀 영역은 `scene-art-layout.js`, 실제 이동을 막는 바닥 면적은 `world.js`에서 관리한다. 문기둥, 우물, 앞쪽 지붕은 지형 이미지의 해당 부분을 발 좌표 기준으로 다시 합성해 인물과의 앞뒤 관계를 만든다. 색 복원은 그림에 있는 우물 이끼의 경계 안에서만 일어나며 돌의 원래 명도와 질감이 보인다.

검수는 광장에서 우물과 작업장을 찾고 성문을 통과해 짧게 사냥하는 연속 동선으로 한다. 창이 작아져도 길과 울타리, 플레이어와 몬스터의 실루엣을 구분할 수 있는지가 기준이다.

### 플레이용 에셋 제작 프롬프트

채택 시안과 배치 도식을 참조하여 내장 이미지 생성 도구로 제작했다.

<details>
<summary>월드와 스프라이트 프롬프트</summary>

- 월드 배경. Create the finished playable environment image for a cozy original grayscale pixel-art RPG. This is a landscape GAME MAP BACKGROUND, not a title or loading illustration, no characters, monsters, particles, overlays, letters, graphic labels, UI, borders, or horizon. The first reference is a strict layout diagram; retain its landmarks, spatial composition, object footprints and open gate aligned with the horizontal road. Ignore all diagram colors, labels and flat graphic style. The second reference is the approved visual style to match very closely: authentic richly detailed grayscale pixel art, a few dozen effective gray tones, snapped coarse square pixel clusters, rounded medieval fairytale forms, clean dark pixel contour, tiled slate roofs, foliage in fine pixel clusters, clear value hierarchy, daylight. Compose one continuous bird's eye 3/4 playfield edge to edge from above, with close context and zero sky. The LEFT 48% is a beautiful dense small stone village like the second reference, with a spacious circular pale cobblestone plaza, a roofed stone well left-center at 19% horizontal and 36% vertical with just gray moss on lower right front stones, and a visibly distinct detailed smith's workshop north-east of the well at 32% horizontal with open arched front, anvil and tool rack. Small surrounding cottages, gardens, masonry, pots, stacked barrels and trim. The tall narrow north-south stone boundary wall and open gate stay at about 47% horizontally, centered opening at 50% vertically wide enough to walk due east on the same road. Build two stout posts and doors propped away from a very clear opening, no closed gates or walls across the path. The RIGHT 52% is a contiguous first hunting meadow, with a branching pale dirt track, clear flatter floor in the middle, wildflower/grasses in varied grayscale clusters, art-directed rocky and forested borders, very few tall props across the clear central field. All foliage including moss must be completely achromatic neutral gray. Treat background density economically in walkable areas. Favor the craft, composition and charming texture of the style reference over a flat illustration. Precise 2D tile-map environment read from the top with slightly elevated eye. High-quality game level artwork, sharp pixel edges, no camera effects.
- 마을 인물. Use the attached approved art only as style reference. Produce actual original authentic, disciplined pixel-art game sprite cutouts suitable for pasting into this existing grayscale medieval RPG. Readable solid dark outlines, gray clustered pixels, highlights with bright gray, compact rounded slightly cute proportions, pixel detail, neutral pure grayscale. Isolated on genuine transparent alpha with no drop shadows outside bodies, no letters or guide lines, no labels or logos, no backdrop, no UI, no swatches or scenery. Fixed 2D three-quarter view from slightly above and all facing the lower right on the map as appropriate, consistent flat daylight. Pixel grids have clean hard edges. Create one 4-column by 2-row atlas, landscape format, eight separate full-body humanoid sprites in exactly eight evenly spaced cells with generous transparent padding on all sides, small feet all at the same relative baseline in each cell. Top row left to right: young shield knight with dark short hair similar to the reference's playable adventurer; a burly dark-cloaked human beast-tank with wolf-pelt shoulders; gentle book-and-staff cleric; friendly young herbalist carrying a shoulder bag. Bottom row left to right: nimble short-haired twin-dagger rogue; hood-down archer with a simple shortbow; gray-haired village well keeper in a light apron with hair bun very like the style reference; a friendly broad-shouldered village trainer with a wooden practice sword. Equal individual scale, same face language throughout. Each sprite is just an idle standing pose, small 26-to-32-pixel-style across the actual body, classic game-scale pixel art expanded cleanly. Use only those eight characters.
- 들판 생물. Use the attached approved art only as style reference. Produce actual original authentic, disciplined pixel-art game sprite cutouts suitable for pasting into this existing grayscale medieval RPG. Readable solid dark outlines, gray clustered pixels, highlights with bright gray, compact rounded slightly cute proportions, pixel detail, neutral pure grayscale. Isolated on genuine transparent alpha with no drop shadows outside bodies, no letters or guide lines, no labels or logos, no backdrop, no UI, no swatches or scenery. Fixed 2D three-quarter view from slightly above and all facing the lower right on the map as appropriate, consistent flat daylight. Pixel grids have clean hard edges. Create one 2-column by 2-row atlas of exactly four evenly spaced fantasy creature sprites, with plenty of transparent margin inside each quadrant. Top left: small gray wolf in natural alert four-legged posture looking right, light face, short upright ears. Top right: dark wild boar at same body scale, small pale tusks. Bottom left: bigger intimidating dark horned ram boss, curled pale rocky horns, solid legs. Bottom right: small friendly gray stone training golem with distinct stacked limbs and a carved upper plate, standing upright. No poses other than the four individual idle poses, no supporting objects, no glyphs. Same pixel density and cozy tone as the reference game environment.

</details>

## 04 회차 · 확정과 지도

사용자가 03 회차의 월드와 작은 도트 인물 스타일을 승인했다. [미니맵 그림](../src/art/wellside-minimap.png)은 확정 월드를 수직으로 내려다보는 도트 지도로 제작했다. 우물 광장, 작업장 지붕, 성문과 갈라지는 들판 길을 원본과 같은 위치 관계로 그렸다. 표시 좌표는 플레이 월드를 기준으로 하며, 흰 마름모와 노란 마름모는 캐릭터와 현재 퀘스트 목표다.

<details>
<summary>내장 이미지 생성 도구 미니맵 프롬프트</summary>

Create an original 16:9 gray pixel art RPG minimap, a cartographic redraw of this level at exactly vertical 90-degree nadir. Think satellite image mixed with a medieval ink game map, NO perspective, NO facade, NO side walls, NO stair risers, NO height projected toward viewer. We ONLY see the top surfaces of roofs, tree crowns, the circle of the well from directly overhead, the road surface, and grass. Reconstruct using this reference's plan locations: big detailed light circular cobbles on left centered (20% across,57% down), tiny black ring for well at that precise center; a large rectangular smithy roof at (32%,31%); three small roofs at the reference positions arranged around plaza. The long straight north-south boundary stone wall at 46.5% across with an opening at 52% down. Pale stone path crosses that opening from the village; pale dirt forks at (66%,52%) into two paths that reach the east edge at y30% and y61%. Gray meadow with trees around outside and distinct grouped rock outcrops. Roof footprints look like colored grayscale rectangles viewed as roofs from a true plan, interiors of foliage are dark charcoal pixel clusters, paths are distinctly silver, clear visual hierarchy for shrinking down to 190 pixels wide. No front wall graphics at all. Keep world boundaries and matching x y positions, no labels or interface or icons, no color. Use a restrained clean technique and high quality miniature plan with warm-free grayscale.

</details>

## 05 회차 · 색이 있는 HUD와 전투 자세

플레이 월드는 승인된 흑백 도트풍이다. UI에는 붉은 체력, 파란 마나, 금색 퀘스트와 보상, 적갈·청·녹·금·보라의 기술 슬롯을 사용한다. 퀘스트 일지는 양피지, 가방은 도트 장비표 문법으로 그린 게임 창이다. [HUD 도트 아이콘](../src/art/hud-icons.png)은 투명 아틀라스이고, UI에서는 각 기능에 맞춰 채색한다.

- [기사](../src/art/knight-motion.png)는 걷기·검격·방패 도발 각 4프레임, [들짐승](../src/art/wolf-motion.png)은 걷기와 돌진 각 4프레임이다.
- [나머지 다섯 직업의 기술 자세](../src/art/role-motions.png)는 준비와 발동 두 장씩이다. 정지와 기본 보행은 기존 승인 스프라이트와 발 동작을 이어 쓴다.
- 실제 발 좌표를 고정하고 자세, 타격 섬광, 피해 숫자와 음향을 같은 충돌 이벤트에 맞춘다. 반동은 그려지는 자세에 적용하며 월드 충돌은 발 좌표를 따른다.

<details>
<summary>내장 이미지 생성 도구 아틀라스 프롬프트</summary>

- 기사. Use the upper-left shield knight in the supplied reference as the SAME consistent character. Create a production sprite sheet for a grayscale 2D pixel RPG, true transparent background, landscape, exactly four columns by three rows of equal rectangular cells with wide transparent padding and no guides or writing. Each cell contains only one complete knight, always looking to the RIGHT in the same shallow three-quarter side view, boots aligned within the bottom of each cell, same scale and outfit as original, messy black hair, black-gray short cloak, diamond shield, short steel sword. Keep the palette purely black white gray, crisp clustered classic 32px sprite pixel art enlarged, no noise. Row 1 four visibly different walk frames: right foot extended front, passing in mid-stride both boots aligned, left foot extended front, bounce passing frame; feet must have real positional difference. Row 2 sword strike: blade retracted behind shoulder / blade starts diagonal cut / strong fully extended forward-right cutting follow-through with arm out / return with sword down. Row 3 shield taunt: shield tucked and crouch / shield lifted / shield clearly thrust far forward with torso committed / recovery lowering shield. No detached effects, no text, no sound icons, nothing outside these 12 isolated drawings. Consistent recognizable same knight face, silhouette and gear across all frames.
- 들짐승. Create a true transparent grayscale pixel sprite atlas for the gray wolf at the upper-left of the reference. The same wolf and same proportions, strictly original grayscale 2D pixel art matching the attached reference. Exactly four columns by two rows of equal rectangular cells. Eight frames with generous transparent margins between all poses, full creature including paws and tail in each cell, paws at the same relative ground baseline, face RIGHT. Row one walk cycle: left feet stretch, passing paws, right feet stretch, passing paws, visible alternating dark and light legs. Row two attack cycle: lowers and braces / powerful stretched forward lunge with open mouth / paws catch ground and body low / recovery to standing. Same stable head markings, ears and muzzle in each frame. Readable at small 36px sprite size, crisp pixel clusters enlarged without soft shading. No labels, scenery, ground, extraneous graphic FX or shadows.
- UI. Create a 4 column by 3 row atlas of twelve tiny original videogame inventory and skill inventory icons on a TRUE transparent alpha background, each neatly centered in equal cells with generous empty margins. Use the attached grayscale pixel RPG as style and palette reference. Strong readability at 24 x 24 pixels, sharp hard-edged 16 bit pixel icon cluster work blown up cleanly, ivory glints, mid-gray materials, black edges. Each cell holds exactly one isolated object, no buttons, no borders, no circles behind icons, no text or logos. Row 1 from left: a diagonal short sword, a straight heraldic shield, a boot with two motion ticks, and an open palm. Row 2 from left: two crossed short swords for auto hunt, a rolled parchment quest scroll, a round leather adventure backpack, and a small sounding horn. Row 3 from left: a pale shard of bone wrapped in fur, a diamond-shaped iron pendant on a loop, two coins overlapping, a silver magic staff with a diamond tip. Mostly grayscale with ivory highlights. Adequate spacing and exactly 12 icons. No real products.
- 직업별 기술. True transparent production sprite atlas, exactly FIVE columns by TWO rows of equal-sized cells, wide horizontal sheet. No labels, grid lines, numbers, graphics effects, background, floor or shadows. Crisp grayscale pixel-art 2D RPG with body design and matching gray palette taken from attached character atlas. Each cell has generous fully transparent padding and one complete figure, matching scale, boots on a consistent local bottom baseline and three-quarter side facing right. Five columns left to right with identical characters from the reference: (1) broad dark-haired BEAST TANK with pale wolf-pelt on shoulder and cloak; (2) PRIEST with hood, open book and long ornate pointed staff; (3) female HERBALIST with apron, kerchief, bag and vial; (4) short-haired TWIN DAGGER ROGUE with cape; (5) young ponytail HUNTER with straight shortbow. Row 1 for the same five characters: wind-up poses respectively wide braced crouch taking breath, staff angled backwards near shoulder and holding book, taking vial from satchel, drawing daggers back close to hip, pulling the bowstring taut. Row 2 for the exact same five characters: committing poses respectively broad-chested roaring with arms spread strongly, staff raised toward right with open book, extending vial-hand pointed toward right, lunging with two blades tasting direction right, bow extended right after releasing string. Use small authentic high readability retro pixel sprites enlarged sharp, no degradation of existing outfits, elegant calm monochrome. Only the 10 isolated sprite poses, keep them separate.

</details>

## 06~08 회차 · 전투 숫자, 기술과 상점

- 전투 숫자는 이름과 월드 그림 위에서 올라온다. 평타는 금색, 스킬 피해는 주황색, 피격은 붉은색, 치유는 녹색을 사용한다.
- 방패의 호와 섬광, 포효의 충격파, 응급 치유의 문양, 회복 연고의 십자, 기습의 교차 궤적, 발목 사격의 투사체와 발목 고리를 직업별로 사용한다.
- 작업장 앞 상인 류는 장부를 든 흑백 도트 스프라이트로 구분한다. 상점의 도트 물약은 체력이 붉은색, 마나가 푸른색이다. 미니맵의 청록 네모는 상점 위치를 표시한다.

## 09~18 회차 · 전투와 장비 화면

황금 준비 바가 기술 슬롯 위에 기본 공격을 예고한다. 시계형 어두운 덮개와 초 단위 숫자가 남은 재사용 시간을 함께 표현한다. 황금 지면 링은 기본 공격 범위 안의 자동 목표, 밝은 회색 링은 포커스 중이지만 기본 사거리 밖인 목표다. 캐릭터 초상에서 여는 장비 창은 무기와 장착 칸, 시트 수치를 제공하며 좁은 세로 화면에서 두 탭으로 접는다.

## 19~28 회차 · 대장간과 부활

대장장이 한은 작업장 앞에서 망치와 두꺼운 앞치마로 식별되는 흑백 도트 인물이다. 생성 스프라이트는 `src/art/blacksmith.png`에 투명 배경으로 적용했다. 수리·강화는 재료 색을 덜어낸 진한 자주색 게임 창에서 보여주고, 실습과 실제 장비를 시각적으로 구분한다. 사망 창은 피격 위치를 배경에 남긴 채 우물가 부활 확인과 내구도 손실을 표시한다. 우물 복원 직후에는 색이 돌아오는 장면 위에 짧은 초록 안내가 나타난다.

## 29~49 회차 · 타격과 부활 화면

무기 충돌에는 적 위치에 짧게 도트 스파크를 표시한다. 사망 후에는 캐릭터가 기울어 앉고, 귀환 확인 시 빛 입자가 몸 쪽에 모인 뒤 화면을 덮는다. 마을로 화면이 열리면 가벼운 빛 테두리와 기상 자세로 조작을 돌려준다. 작은 화면에는 큰 지도, 가로 터치 스틱, 42px 가방 칸을 제공한다. 모션 감소에서는 회전과 입자를 생략한 짧은 복귀를 사용한다.

## 비교 후보

| 시안 | 표현 | 상태 |
| --- | --- | --- |
| [01 목판화](art-candidates/village-01-woodcut.png) | 밝은 종이와 굵은 판화 윤곽, 적은 질감 | 비교 보관 |
| [02 도트](art-candidates/village-02-pixel.png) | 작은 스프라이트, 정돈된 돌길, 깨끗한 명도 구분 | 채택 |
| [03 과슈](art-candidates/village-03-gouache.png) | 부드러운 회색 물감, 연필 질감, 둥근 그림책 실루엣 | 비교 보관 |

## 124 빌드 · 확장 아트

| 저장한 에셋 | 내장 ImageGen 제작 조건 |
| --- | --- |
| `src/art/wellside-restored.png` | 기존 우물가 도트 배경과 지형을 유지하며 녹색 풀, 황토색 포석, 적갈색·남색 지붕으로 복원 |
| `src/art/east-meadow.png` | 원본 들판과 이어지는 왼쪽 상단 포석길, 중앙의 넓은 사냥 바닥, 동남쪽의 돌샘 |
| `src/art/halfcolor-forest.png` | 남쪽 오솔길과 넓은 숲 공터, 북서·남동에 흑백 수목을 남긴 도트 배경 |
| `src/art/forest-creatures.png` | 투명 2×2 아틀라스에 청록 꼬리 담비, 이끼뿔 토끼, 보라 가시등 멧돼지, 빛나는 뿔의 수호수 |

원래 우물가의 도트 구도는 참조했다. 숲은 남쪽 입구·넓은 공터·군데군데 회색 수목을 지정했다. 동쪽 샘터는 폭이 넓은 전투 공간과 연결되는 상단 포석길을 지정했다. 복원판은 기존 건물·우물·성문의 위치와 윤곽을 유지하며 색만 되돌리도록 생성했다. 네 몬스터는 투명 아틀라스의 각 사분면에 배치하고 실제 알파 범위를 기준으로 잘라 발 위치를 맞췄다.

<details>
<summary>확장 에셋 생성 프롬프트 원문</summary>

**겹빛 숲**

Use case: stylized-concept. Asset type: original top-down 2D pixel-art walkable terrain background for an existing browser RPG. Input is a style reference only (cute retro RPG pixels, readable forms, camera angle); produce a different forest scene. One square 1024×1024 continuous gameplay map, straight overhead in same slightly angled view. Environment is a partly repaired woodland with pale ivory footpaths, mossy teal/olive trees, warm low autumn accents, and irregular patches of purely gray foliage. A wide playable sand trail enters exactly bottom center, goes up at center, then branches very broadly left and right into three very large mostly empty clearings. Enforce ground clarity. Dense blocky tall tree tops fill the four outside corners and the two side edges, and top edge forms a green woodland horizon. Interior of all three clearings is 75 percent empty flat mossy grass or clean sandy trail with minimal small ferns; no large rocks, ravines, water, or barriers inside clearings. Bottom-center edge is a clean 25% width sandy trail at the entrance. Include a couple of striking silvery gray ghost groves amid the colored palette, soft afternoon lighting, large crisp pixel clusters, fine dither only sparingly. No characters, no sprites, no playable UI, no words, no numbers, no borders, no compass. Original commercial game backdrop.

**우물가 복원**

Use case: style-transfer. Asset type: game background color restoration variant. Edit image 1 now. Colorize this exact existing grayscale 2D retro pixel-art gameplay map using a warm muted nature palette. Preserve every location, shape, angle, camera, crop, outline, footstep, path, moss shape, and every building exactly, especially the middle wall and gate, circular plaza, well and houses; this game uses invisible hitboxes fixed to the current pixels. Color only: oak green and muted olive grass and trees, pale cream/taupe paving, clay red and soft muted navy roofs, warm umber doors, peach plaster, clear blue gray stone, ivory and ochre flowers. Do not repaint shapes, do not redraw the map, do not move anything or add anything, no labels, characters or visual effects. The aspect ratio is the same wide 1.708:1 map. Restore the color as an aligned paint pass with the same carefully drawn pixel clusters.

**동쪽 샘터**

Use case: stylized-concept. Asset type: pixel art terrain backdrop for a walkable east continuation of the meadow on the right of the reference, a NEW map piece. Tall portrait 3:4 ratio. Match the slightly elevated top-down perspective, sprite field floor scale, clean late 16-bit pixel clusters. A wide beige trail enters precisely the left edge at 27% of height, curves gradually into a very broad grass basin open enough to fight monsters, then bends south to a subtle spring of smooth standing stones near lower-right. Dense cool green pines and purple-gray clusters around outer east edge, top edge and southern border, wildflowers and grasses at the margins, broad flat empty grass clearings throughout center and lower half. Soft olive grass, tan trail, moss green tree top color, low warm daylight. Use readable sparse texture. No buildings, no characters, no words and no UI; no continuous impassable river or ravine, no border. Looks like another playable screen aligned beside the right hand clearing in the input.

**크리처 아틀라스**

Use case: stylized-concept. Asset type: transparent 2x2 sprite atlas of four different original small RPG creatures, roughly equal size per cell, each completely isolated on real transparent background. Reference is solely for style (clear pixel clusters, side/top three-quarter view facing left, slightly cute monsters with defined dark silhouette). In exact reading order with extensive transparent padding: top left an agile russet-and-vivid-turquoise marten with long glowing aqua tail and a warm copper face, thin arcing tail; top right a compact sage-green rabbit with two cream moss horns and large ears; bottom left a bulky purple bristled woodland boar with pale thorn leaves along the crest; bottom right a dark indigo guardian stag with rusty gold bark armor and broad luminous antlers. Creature only, no ground or shadow, no text, no separators, no scenery, four clearly separated sprites in their respective equal square quadrants. Crisp intentional pixels, retro RPG, retain practical silhouettes at 48px game size.

</details>

## 제작 정보

시안 세 장은 내장 이미지 생성 도구로 제작했다. 고정 구도와 개별 화풍을 비교하기 위한 아트 레퍼런스다.

<details>
<summary>생성 프롬프트</summary>

1. Original concept art candidate for a lightweight Korean web RPG. Show the same playable first village at an elevated strict 2D three-quarter view suitable for walking around, loose overview showing the walkable plaza, a circular stone well centered slightly to the left, a workshop above it to the right, a gated path leading right to a meadow, a tiny player with a shield and the well keeper near the well. True achromatic grayscale environment in neutral daylight, with a single small patch of naturally muted green moss on the well where color came back. The characters, props, paths and walls must remain immediately readable at small window sizes. Wider horizontal image, clear spatial relationships, no lettering, symbols, HUD, frame, panels, branding or text. This is one concept candidate, not a moodboard. Style candidate: hand-cut relief wood engraving fantasy, deliberate bold black outlines and smooth pale ivory-gray open negative space, restrained hatch and scratch textures on rooftops only, shape-led strong composition, paper-grain printmaking. Emphasize crisp simple silhouettes and a strong value hierarchy. Delightful animation-ready shapes and sophisticated ink work. Absolutely no sepia or warm palette.
2. Original concept art candidate for a lightweight Korean web RPG. Show the same playable first village at an elevated strict 2D three-quarter view suitable for walking around, loose overview showing the walkable plaza, a circular stone well centered slightly to the left, a workshop above it to the right, a gated path leading right to a meadow, a tiny player with a shield and the well keeper near the well. True achromatic grayscale environment in neutral daylight, with a single small patch of naturally muted green moss on the well where color came back. The characters, props, paths and walls must remain immediately readable at small window sizes. Wider horizontal image, clear spatial relationships, no lettering, symbols, HUD, frame, panels, branding or text. This is one concept candidate, not a moodboard. Style candidate: an authentic pixel art game screenshot art direction, precise hard pixel clusters without vector smoothing, 16-bit era craft with a restrained approximately eight-tone grayscale palette, compact chunky cottages, nuanced tiled stone patterns, full character sprites at 24 pixel scale relative to the architecture, consistent tile grid and elevation. A carefully composed fully realized game scene with modern readability and absolutely no user interface.
3. Original concept art candidate for a lightweight Korean web RPG. Show the same playable first village at an elevated strict 2D three-quarter view suitable for walking around, loose overview showing the walkable plaza, a circular stone well centered slightly to the left, a workshop above it to the right, a gated path leading right to a meadow, a tiny player with a shield and the well keeper near the well. True achromatic grayscale environment in neutral daylight, with a single small patch of naturally muted green moss on the well where color came back. The characters, props, paths and walls must remain immediately readable at small window sizes. Wider horizontal image, clear spatial relationships, no lettering, symbols, HUD, frame, panels, branding or text. This is one concept candidate, not a moodboard. Style candidate: hand-painted grayscale storybook gouache and pencil, soft gray washes with a few sharp pencil edges, silver light on the plaza, tangible brushwork and subtle paper fiber, whimsical gently uneven slate buildings, friendly expressive small characters, clear pale paths against charcoal rocks and shrubs. An inviting village with a quiet mystery, no exaggerated cinematic effects or realistic lens blur.

</details>


## 125~131회차 · 경계와 인물 시트

- 기존 우물가 도트 그림을 기준으로 ImageGen에서 숲 위쪽을 채울 수관(canopy.png), 복원 뒤 인물·짐승과 직업 그림을 제작했다. 같은 자세와 프레임 구성을 참조해 흑백에서 색이 돌아올 때 발 위치와 동작을 유지한다. src/art 아래 people-restored, creatures-restored, knight-restored, wolf-restored, role-restored PNG를 사용한다.
- 상인 류, 대장장이 한, 숲지기 솔과 이야기 속 나루, 측량사, 관리 Agent는 story-cast.png에서 각자의 실루엣과 소품을 구분한다. 실제 프레임과 출처는 src/scene-art-layout.js 및 src/presentation-atlases.js, [이미지 시트](lore/README.md)를 확인한다.
- 도감의 지역과 인물 이미지는 게임 원본 영역을 브라우저 캔버스에서 잘라 확대했다. 원본 아틀라스 교체 후 시트와 도감 재생성, 흑백·컬러 얼굴과 이름의 매칭, 걷기·타격 중 발 위치, 세로 화면의 말풍선과 상호작용 표식을 재검수한다.


## 132~144회차 · 방울다리와 흰꽃나무

게임의 기존 구도와 좌표를 참고해 ImageGen으로 원화를 만들었다. 건물 사이를 통과하는 돌계단과 등불, 개울을 가로지르는 목교가 하나의 오르막으로 읽혀야 한다. 동문 밖은 흰꽃나무를 사이에 둔 두 길이 세 개의 돌에서 합쳐진 뒤 작은 샘물로 이어진다. 양 갈래는 지름 24px의 발판보다 넓다. 뿔 말뚝 두 개가 남쪽 정예 구역을 알린다.

| src/art 원본 | 역할 |
| --- | --- |
| bellwood.png | 두 집 사이 돌계단부터 폭포, 방울다리와 겹빛 숲까지 |
| bell-closed.png | 복원 전 끊긴 다리와 덤불 |
| well-bank.png | 우물과 광장, 작업장과 동문 |
| whiteflower-path.png | 흰꽃나무와 아랫길, 북쪽 갈림길, 샘물. 143회차에 흙길 폭을 약 40px로 조정 |
| old-wood.png | 카메라 여백에 이어지는 북동쪽 숲 |
| horn-stake.png | 투명 배경의 경고 말뚝. 좌우 방향과 크기를 달리해 배치 |

합성 기준은 src/crossings.js와 docs/lore/pack-map.mjs다. 원점 (−300, −1000)에서 2780×2120 영역을 panorama.png에, 닫힌 다리만 bridge-gap.png에 저장한다. 필드와 지도는 src/scene-art.js에서 같은 지형을 읽는다. src/watercourse.js의 물살·포말·등불·꽃잎은 모션 감소 환경에서 재생하지 않는다. 복원 전 흑백과 이후 컬러, 솔의 대화 표식, 방울다리 난간, 정예 경계와 두 갈래의 발 위치를 확인한다.


## 146~158 · 권역과 장비

- src/art/land-west.png, land-south.png, land-east.png, land-north.png는 색이 돌아온 지형 원본이다. src/landscape.js에서 원화, 경계 패치 land-gates.png와 cart-turn.png, 복원 단계를 결합한다. 서식지용 field-*.png는 npm.cmd run build:field로 만든다. 황금 선은 ROADS에서 직접 그리며 지도 원본에 굽지 않는다.
- src/art/trail-items.png는 초반 희귀 단품과 전리품 원화다. npm.cmd run build:items로 흑백·복원판을 만든다. docs/lore/set-sources/sheet-0~7.png는 손·발·허리·머리·어깨·손목·다리·상의 순서다. npm.cmd run build:sets로 80픽셀 8열 38행의 sets-gray/restored와 실사용 3행의 sets-live-gray/color를 재생성한다. 셀 중복과 투명 여백을 확인한다.
- 항구의 원화는 src/art/harbor.png, harbor-cast.png다. 4인 전신 컨셉은 연이·다온·해람·보라 순이다. 2장 구현 전 이동·전투 프레임은 별도 제작한다. 이름·대사·관계·장비 출처·그림은 새로 만들었다. 출시 전 원화와 음원 출처를 구분하여 재검토한다.
- 387회차의 [조사 지점 원화와 제작 방법](pass-383/README.md)은 장소별 대화 제목 옆의 34~40px 그림에 쓴다. 인물과 보상은 기존 그림을 유지한다.
