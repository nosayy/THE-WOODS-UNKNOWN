# LUMEN – koreňový predátor V4 (samostatný test)

Schválený originálny štvornohý model vytvorený v Blenderi 4.3.2. Pôvodný `forest-entity.glb`, produkčný `index.html`, `src/main.js`, ani pôvodná herná AI sa nemenia. Nový test používa rovnakú hernú logiku prostredníctvom oddeleného HTML vstupu a import mapy. Pôvodný IndexedDB checkpoint je izolovaný od databázy testu.

## Hrateľné odkazy
- `predator-viewer.html`: 3D náhľad, všetkých 14 klipov, časová os a kostra.
- `predator-test.html?debug=entity`: celá hra, predátor V4, debug scenáre.
- Pôvodný vstup `index.html`: zostáva nezmenený s pôvodnou entitou.

## Asset a mobilný formát
- `assets/entities/forest-predator-v4.glb`, binárny glTF 2.0, 12 286 972 bajtov.
- 49 300 tris; 42 774 exportovaných vrcholov po UV/normal rozdelení (25 518 zdrojových).
- Jeden skinned mesh, jeden PBR materiál, 51 kostí; max 4 normalizované váhy, unsigned short súčet 65535.
- Zdrojová výška 1,90 m, Scale 1, up +Y / forward +Z v glTF, stabilný Root. Štyri zdrojové 2048 PNG mapy; mobilný GLB používa kvalitnú 2K BaseColor WebP, pixelovo identické lossless WebP normal/ORM (R AO, G roughness, B metalness) a samostatnú 1K emissive oči. `EXT_texture_webp`, `KHR_materials_emissive_strength`, žiadny Draco/KTX dekóder.
- Testovací loader používa výlučne vizuálne prispôsobenie rozmeru pre existujúce dvere chaty (šírka 1,12 m). Odpočinková šírka 1,00 m, výška 1,51 m; pri 13 vzorkách Idle/Walk/Run/Attack max šírka 1,108 m, max výška 1,53 m, dosah pri útoku 1,76 m. Upravené vizuálne tempo kroku kompenzuje mierku. AI, kolízie, pozície, poškodenie a sieť zostávajú autoritatívne v pôvodnom kóde. Úzke otočky v reálnych interiéroch a pocit z prenasledovania ešte treba potvrdiť fyzicky na Androide.

## Akcie
| Action | Snímky pri 30 FPS | Úloha |
|---|---:|---|
| Idle | 0–120 | dýchanie |
| Walk | 0–31 | plíženie |
| Run | 0–19 | beh |
| Attack | 0–84 | náprah, kontakt f36, zotavenie |
| Death | 0–89 | pád |
| Listen | 0–60 | načúvanie |
| Search | 0–90 | prehľadávanie |
| Roar | 0–72 | rev |
| Stagger | 0–36 | zakolísanie |
| Retreat | 0–42 | cúvanie |
| Crawl | 0–60 | nízke plíženie |
| TurnLeft | 0–24 | prešľap doľava |
| TurnRight | 0–24 | prešľap doprava |
| Pounce | 0–60 | výpad skokom |

Pôvodný bridge používa prvých päť akcií. Deväť ďalších je dostupných v 3D prehliadači; napojenie na AI je budúca funkcia. Autoritatívne načasovanie zásahu nemeníme. Root nemá v žiadnom klipe root motion. Presné dĺžky a 825 vzoriek zdrojových animácií overené v Blenderi.

## Overenie
- glTF Khronos validátor: 0 chýb, 1 upozornenie Blender exportéra (`NODE_SKINNED_MESH_NON_ROOT`); reálne skinned mesh transformácie, výška a animácie overené v Three.js.
- `node --test src/*.test.js src/world-v2/*.test.js`: 297/297.
- `CHROMIUM_PATH=/path/to/chromium python tools/check-predator-v4.py /path/to/three /path/to/output`: načítanie 14 animácií, skinned mesh, päť autoritatívnych vizuálnych stavov, zobrazenie všetkých máp, fit, 12 scenárov boja/navigácie, pôvodný asset a izolované checkpointy, reálny mobilný vstup a UI.
- Zameranie: mobilný prehliadač Chromium emulovaný. Fyzický POCO X7 Pro a priame internetové CO-OP dvoch telefónov zostávajú na používateľské overenie.

Dokončený zdrojový `.blend` a 2K PNG mapy odovzdané samostatne; nemusí sa sťahovať pri hre.
