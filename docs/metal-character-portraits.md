# 메탈베이 등장인물 공식 이미지 등록 현황

2026-11-29 기준 기존 메탈베이 등장인물 61명을 개별 조사했다. 38명에 48장의 이미지를 등록했고 23명은 검증 가능한 원본 또는 포장 포즈를 확보하지 못해 이미지 없이 유지했다. 미확보는 공식 그림이 존재하지 않는다는 뜻이 아니다.

시즌별 이미지: 1기 19장 · 2기 17장 · 4D 12장 · 제로G 0장.

## 표시 방식과 선정 기준

- 목록 카드는 4:3 영역에서 상반신 중심으로 표시하고 상세 화면은 전신을 표시한다.
- 전체 목록은 확보한 이미지 중 최신 시즌을 대표로 사용한다. 시즌 필터는 해당 시즌 그림만 사용하며 다른 시즌 그림으로 대체하지 않는다.
- 2기 강타는 사용자가 선택한 BB-70 갤럭시 페가시스 박스 포즈다.
- 같은 시즌에 공식 후보가 여러 장이면 실제 정식 완구 포장과 일치하는 포즈를 선택했다. 모조품 포장은 근거로 사용하지 않았다.
- 공식 팬클럽·공식 설정 자료·공식 게임 아트와 공식 홍보 그림의 재게시 원본을 확인했다. 팬아트와 방송 장면 캡처는 사용하지 않았다. 게오르그는 사용자의 명시적인 요청에 따라 공식 전신을 AI 리터칭하고 잘린 신발 끝을 복구한 예외이며 원본 목록에 가공 사실을 기록했다.
- 이미지 시즌은 원화의 시기를 뜻한다. 기존 등장 시즌, 사용 베이, ID와 제품 연결을 추가하거나 변경하지 않았다.

## 배경 제거와 보존

최종 PNG에는 실제 알파 투명도가 있다. 원본과 포장 대조 자료는 작업 캐시 .cache/research/metal-character-art/에 보존했고, 공개 출처·선정 근거·출력 SHA-256은 [원본 목록](../data/source/metal-fight-character-images.mjs)에 기록했다. 런타임에는 로컬 이미지 경로와 이미지 시즌만 추가한다.

배경 제거는 내장 ImageGen의 편집 기능을 사용했다. 원본에서 인물 전체를 분리하고 포즈·얼굴·복장·색·선화·런처를 유지하며, 프레임·바닥·배경만 투명하게 제거하도록 지시했다. 개별 프롬프트와 출력 경로는 각 조사 그룹의 처리 기록에 보관했다. 이 편집 결과는 원본과 픽셀 단위로 동일한 알파 원본이 아니며, 미세한 선·명암 차이는 원본 목록의 처리 메모에 남겼다.

공통 편집 지시: “Remove only the background and decorative frame. Preserve the complete original character, exact pose, facial expression, costume, linework, colors and launcher. Do not redraw, invent missing body parts, add text, shadows or a new background. Use actual alpha transparency around the silhouette and in every gap.”

## 등록 목록

웨일즈·소피·아르고 추가: 사용자가 선택한 전신 재게시본을 사용했다. 웨일즈의 체크무늬와 소피의 밝은 배경을 내장 ImageGen으로 제거했다. 아르고는 추가 요청에 따라 원래 얼굴·체형·의상·포즈를 기준으로 선과 셀 채색을 다듬고 홍보 배경·로고·문자·별도 베이를 제거했다. 모두 2기 이미지로 연결하며 원본과 픽셀 단위로 동일하지 않은 AI 편집본임을 원본 목록에 기록한다. 전체 프롬프트는 `output/character-retouches/2026-11-29/wales-sophie-argo-prompts.json`에 보존한다.

크랩킹·피닉스·하늘 추가: 공식 팬클럽의 1기 제작 설정화에서 정면 전신을 선택하고 사용자의 요청으로 애니 스타일 리터칭과 배경 제거를 진행했다. 사용자가 사이트 반영을 명시적으로 요청한 1024×1536 투명 PNG 3장을 1기 이미지로 연결했다. 공식 원본 그대로가 아닌 AI 리터칭 파생본이며, 원본 출처·선정 근거·가공 사실·SHA-256은 원본 목록에, 전체 프롬프트는 `output/character-retouches/2026-11-29/prompts.json`에 보존한다.

게오르그 추가: 사용자가 선택한 639×946 전신과 1600×1200 상반신 홍보 그림을 내장 ImageGen의 입력으로 사용했다. 기존 포즈·얼굴·의상을 기준으로 선과 채색을 정리하고 잘린 신발 끝을 복구했다. 최종 1086×1448 RGBA PNG는 양쪽 신발과 실제 투명도를 확인했으며, 공식 원본 그대로가 아닌 AI 리터칭 파생본이다. 전체 프롬프트는 `output/character-retouches/2026-11-29/georg-retouch-prompt.txt`에 보존한다.

| 인물 | 이미지 시즌 | 원본 | 포장 대조 |
| --- | --- | --- | --- |
| 웨일즈 | 2기 | [전신 재게시](https://toppng.com/free-image/beyblade-metal-fusion-wales-PNG-free-PNG-Images_363919) | 사용자 선택 전신 배경 제거 |
| 소피 | 2기 | [전신 재게시](https://www.clipartkey.com/view/JRTimb_beyblade-metal-masters-grand-cetus-beyblade-metal-masters/) | 사용자 선택 전신 배경 제거 |
| 아르고 | 2기 | [공식 홍보 그림 재게시](https://www.imdb.com/pt/title/tt27586204/mediaviewer/rm3875558913/) | 사용자 요청으로 리터칭 및 배경 제거 |
| 크랩킹 | 1기 | [공식 설정화](https://www.beyblade-fc.com/posts/drawn/hunren) | 사용자 요청으로 정면 전신 리터칭본 선택 |
| 피닉스 | 1기 | [공식 설정화](https://www.beyblade-fc.com/posts/drawn/hunren) | 사용자 요청으로 가면 쓴 정면 전신 리터칭본 선택 |
| 하늘 | 1기 | [공식 설정화](https://www.beyblade-fc.com/posts/drawn/hunren) | 사용자 요청으로 정면 전신 리터칭본 선택 |
| 강타 | 1기 · 2기 · 4D | [1기](https://www.beyblade-fc.com/posts/metalfight-chara/yikbue) [2기](https://www.beyblade-fc.com/posts/baku-chara/ahxuwl) [4D](https://www.beyblade-fc.com/posts/4d-chara/llexov) | [1기](https://beystation.com/products/takara-tomy-storm-pegasus-beyblade-bb-28-105rf-metal-fusion) · [2기](https://beystation.com/products/takara-tomy-galaxy-pegasus-beyblade-bb-70-w105r2f) · [4D](https://beystation.com/products/takara-tomy-big-bang-pegasus-beyblade-bb-105-cosmic-pegasus-f-d) |
| 태사자 | 1기 · 2기 · 4D | [1기](https://www.creativeuncut.com/gallery-48/bmmnr-kyoya-tategami.html) [2기](https://www.creativeuncut.com/gallery-48/bmmnr-kyoya-tategami.html) [4D](https://www.beyblade-fc.com/posts/4d-chara/hiixhm) | [1기](https://beystation.com/products/takara-tomy-rock-leone-beyblade-bb-30-145wb) · [2기](https://beystation.com/products/takara-tomy-rock-leone-beyblade-bb-30-145wb) · [4D](https://beystation.com/products/takara-tomy-fang-leone-beyblade-bb-106-130w2d) |
| 노아 | 1기 · 4D | [1기](https://www.beyblade-fc.com/posts/metalfight-chara/eckvau) [4D](https://www.beyblade-fc.com/posts/4d-chara/fcmbvw) | [1기](https://beystation.com/products/takara-tomy-flame-sagittario-beyblade-c145s-bb35-metal-fusion) · [4D](https://beystation.com/products/takara-tomy-flash-sagittario-beyblade-bb-126-230wd) |
| 백두산 | 1기 · 4D | [1기](https://www.beyblade-fc.com/posts/metalfight-chara/qwdyqk) [4D](https://www.beyblade-fc.com/posts/4d-chara/vckkir) | [1기](https://beystation.com/products/takara-tomy-dark-bull-beyblade-bb-40-h145sd) · 4D 단일 공식 후보 |
| 견우 | 1기 · 2기 | [1기](https://www.creativeuncut.com/gallery-48/bmmnr-tsubasa-otori-artwork.html) [2기](https://www.creativeuncut.com/gallery-48/bmmnr-tsubasa-otori-artwork.html) | [1기](https://beystation.com/products/takara-tomy-earth-eagle-beyblade-bb-47-145wd-metal-fusion-e-aquila) · [2기](https://beystation.com/products/takara-tomy-earth-eagle-beyblade-bb-47-145wd-metal-fusion-e-aquila) |
| 지니 | 1기 · 2기 | [1기](https://www.creativeuncut.com/gallery-48/bmmnr-yu-tendo.html) [2기](https://www.creativeuncut.com/gallery-48/bmmnr-yu-tendo.html) | [1기](https://beystation.com/products/takara-tomy-flame-libra-beyblade-bb-48-t125es) · [2기](https://beystation.com/products/takara-tomy-flame-libra-beyblade-bb-48-t125es) |
| 드래곤 | 1기 · 2기 · 4D | [1기](https://www.creativeuncut.com/gallery-48/bmmnr-ryuga-3.html) [2기](https://www.creativeuncut.com/gallery-48/bmmnr-ryuga-1.html) [4D](https://www.beyblade-fc.com/posts/4d-chara/crfntq) | [1기](https://beystation.com/products/takara-tomy-lightning-l-drago-beyblade-bb-43-100hf-metal-fusion) · [2기](https://beystation.com/products/takara-tomy-meteo-l-drago-beyblade-bb-88-lw105lf-metal-masters-with-string-launcher) · [4D](https://beystation.com/products/takara-tomy-l-drago-destructor-beyblade-bb-108-destroy-f-s-toy-top) |
| 다크문 | 1기 | [1기](https://www.zerochan.net/4288622) | [1기](https://beystation.com/products/takara-tomy-dark-wolf-beyblade-bb-29-df145fs-metal-fusion) |
| 레이지 | 1기 | [1기](https://www.creativeuncut.com/gallery-48/bmmnr-reiji-mizuchi.html) | [1기](https://beystation.com/products/takara-tomy-poison-serpent-beyblade-bb-69-sw145sd-metal-fusion) |
| 데스카프리 | 1기 | [1기](https://www.creativeuncut.com/gallery-48/bmmnr-tobio-oike.html) | [1기](https://beystation.com/products/takara-tomy-storm-capricorn-beyblade-bb-50-m145q) |
| 타로 | 1기 | [1기](https://www.creativeuncut.com/gallery-48/bmmnr-ryutaro-fukami.html) | 1기 단일 공식 후보 |
| 루미에 | 1기 | [1기](https://www.creativeuncut.com/gallery-48/bmmnr-teru-saotome.html) | [1기](https://beystation.com/products/earth-virgo-beyblade-mirage-gb145bs-bb-60-takara-tomy-metal-fusion) |
| 단 | 1기 | [1기](https://www.creativeuncut.com/gallery-48/bmmnr-dan-sodo.html) | [1기](https://beystation.com/products/evil-gemios-beyblade-killer-gemios-df145fs-bb-56-takara-tomy-metal-fusion) |
| 레이크 | 1기 | [1기](https://www.creativeuncut.com/gallery-48/bmmnr-reiki-sodo.html) | [1기](https://beystation.com/products/evil-gemios-beyblade-killer-gemios-df145fs-bb-56-takara-tomy-metal-fusion) |
| 남대웅 | 1기 | [1기](https://www.creativeuncut.com/gallery-48/bmmnr-kumade-kumasuke.html) | 1기 단일 공식 후보 |
| 독고충 | 1기 | [1기](https://www.creativeuncut.com/gallery-48/bmmnr-busujima.html) | [1기](https://beystation.com/products/takara-tomy-rock-scorpio-beyblade-r-escolpio-t125jb-bb-65) |
| 장군 | 2기 | [2기](https://www.beyblade-fc.com/posts/baku-chara/yexajo) | [2기](https://beysandbricks.com/takara-tomy-burst-metal-fight-beyblade-anime-2020-explosion-set-anniversary-wbba-bbg-36-b-00/) |
| 메이메이 | 2기 | [2기](https://www.creativeuncut.com/gallery-48/bmmnr-mei-mei.html) | 2기 단일 공식 후보 |
| 게오르그 | 2기 | [전신](https://beyblade.fandom.com/wiki/Klaus) · [상반신 참고](https://onlyhdwallpapers.com/anime-character-klaus) | 사용자가 전신 포즈 선택 및 리터칭·신발 끝 복구 요청 |
| 시저 | 2기 | [2기](https://www.creativeuncut.com/gallery-48/bmmnr-julian-konzern.html) | [2기](https://beysandbricks.com/takara-tomy-burst-metal-fight-beyblade-anime-2020-explosion-set-anniversary-wbba-bbg-36-b-00/) |
| 나일 | 2기 | [2기](https://www.beyblade-fc.com/posts/drawn/aehspk) | 2기 단일 공식 후보 |
| 파우스트 | 2기 | [2기](https://www.beyblade-fc.com/posts/drawn/aehspk) | 2기 단일 공식 후보 |
| 제오 | 2기 | [2기](https://www.beyblade-fc.com/posts/drawn/aehspk) | 2기 단일 공식 후보 |
| 데미안 | 2기 | [2기](https://www.beyblade-fc.com/posts/baku-chara/kaxceb) | [2기](https://beysandbricks.com/takara-tomy-burst-metal-fight-beyblade-anime-2020-explosion-set-anniversary-wbba-bbg-36-b-00/) |
| 잭 | 2기 | [2기](https://www.beyblade-fc.com/posts/drawn/aehspk) | [2기](https://beysandbricks.com/hasbro-evil-befall-killer-beafowl-uw145ewd-metal-masters-beyblade-bb-100/) |
| 아그마 | 4D | [4D](https://www.beyblade-fc.com/posts/4d-chara/gqjwel) | [4D](https://beybladeartshop.com/products/bb-113-scythe-kronos-t125eds) |
| 킹 | 4D | [4D](https://www.beyblade-fc.com/posts/4d-chara/ookxib) | [4D](https://beysandbricks.com/takara-tomy-variares-d-d-metal-fury-beyblade-starter-bb-114-1/) |
| 크리스 | 4D | [4D](https://www.beyblade-fc.com/posts/4d-chara/ttizcy) | [4D](https://beysandbricks.com/takara-tomy-sonokong-phantom-orion-b-d-metal-fury-beyblade-bb-118/) |
| 티티 | 4D | [4D](https://www.beyblade-fc.com/posts/4d-chara/ycgiom) | [4D](https://beysandbricks.com/takara-tomy-sonokong-death-quetzalcoatl-125rdf-metal-fury-beyblade-bb-119/) |
| 라고 | 4D | [4D](https://www.beyblade-fc.com/posts/4d-chara/fcwqpl) | [4D](https://beysandbricks.com/takara-tomy-sonokong-diablo-nemesis-x-d-metal-fury-beyblade-starter-bb-122/) |
| 플루토 | 4D | [4D](https://www.beyblade-fc.com/posts/drawn/jlcttq) | 4D 단일 공식 후보 |
| 요하네스 | 4D | [4D](https://www.beyblade-fc.com/posts/drawn/jlcttq) | 4D 단일 공식 후보 |

## 미확보 목록

| 인물 | 조사 결과 |
| --- | --- |
| 반디 | 공식 전신 원화를 확인하지 못했다. 방송 캡처와 저해상도 게임 초상은 제외했다. |
| 동산도령 | 공식 게임 초상은 있으나 전신 범위를 검증하지 못했다. 팬아트·장면 캡처는 제외했다. |
| 왕대상 | 공식 액션 원화와 설정 자료의 정면상이 서로 다른 자세다. 실제 포장과 일치하는 포즈를 확정하지 못했다. |
| 리치윤 | 공식 액션 원화와 설정 자료의 정면상이 서로 다른 자세다. 실제 포장과 일치하는 포즈를 확정하지 못했다. |
| 챠우싱 | 방송 캡처·얼굴 초상 외에 공식 전신 원화를 확인하지 못했다. |
| 알렉세이 | 방송 캡처·얼굴 초상 외에 공식 전신 원화를 확인하지 못했다. |
| 도라 | 공식 배틀 카드 070·071·072 관련 자료는 찾았으나 실제 그림을 확보해 검증하지 못했다. |
| 노와구마 | 방송 캡처·팬 콘텐츠 외에 공식 전신 원화를 확인하지 못했다. |
| 다무레 | 국내 BB-86 포장 앞·뒤에는 인물 그림이 없었다. 사용할 공식 전신 원화를 확인하지 못했다. |
| 아이언 | 개별 이름과 BB-94로 조사했으나 공식 전신 원화를 검증하지 못했다. |
| 셀린 | 방송 캡처·AI 그림·팬아트 후보를 제외한 뒤 공식 전신 원화를 확인하지 못했다. |
| 엔조 | 방송 캡처와 무관한 자료 외에 공식 전신 원화를 확인하지 못했다. |
| 지구라트 박사 | 국내 BB-102 포장에는 인물 그림이 없었다. 사용할 공식 전신 원화를 확인하지 못했다. |
| 마커스 | 에피소드·방송 캡처 자료 외에 공식 전신 원화를 확인하지 못했다. |
| 혜성 | 공식 포즈가 여러 장이지만 정품 Hasbro 포장·TT 우편 상자에 인물 그림이 없어 포장 포즈를 확정하지 못했다. |
| 듀나미스 | 공식 액션 원화와 설정 정면상이 서로 다른 자세다. 국내·일본 BB-116 및 Hasbro 자료로도 포장 포즈를 확정하지 못했다. |
| 바오 | 공식 명단·설정 자료·BB-116 관련 자료에서 사용할 공식 전신 원화를 확인하지 못했다. |
| 하셸 | BB-121 정품 DX 세트 포장에는 제품만 확인됐다. 사용할 공식 전신 원화를 확보하지 못했다. |
| 케이저 | BB-123 제품 자료와 개별 원화 조사에서 사용할 공식 전신 그림을 확보하지 못했다. |
| 큐크너스 | BB-124 포장의 작은 흉상 후보만 확보했다. 전신을 새로 생성하지 않고 제외했다. |
| 토비 | 실제 알파가 있는 재게시본은 있으나 공식 원화 출처를 검증하지 못했고 흰 테두리도 있어 제외했다. |
| 직소 | BB-116과 개별 인물 자료에서 방송 캡처·팬아트 외의 공식 전신 원화를 확인하지 못했다. |
| 류토 | 확보한 후보는 TV도쿄 로고가 있는 방송 캡처였다. 공식 전신 원화로 사용하지 않았다. |

## 확인 범위

원본 목록과 파일 존재·PNG 알파 채널·중복 시즌·대표 이미지 선정·기존 사용 관계 보존을 검사한다. 데스크톱과 모바일에서 시즌 필터, 검색, 페이지 이동, 상세 시즌 선택, 상세 주소 새로고침, 이미지 실패 시 표시와 화면 넘침을 확인한다. 커밋·푸시·배포는 포함하지 않는다.
