# 메탈베이 설정화 리터칭

2026-11-29. 사용자 요청에 따라 공식 제작 설정화의 정면 전신을 built-in image_gen으로 리터칭했다. AI 보정본이며 공식 배포 원화와 구분한다. 최초에는 미리보기로 보존했으며, 이후 사용자의 명시적인 요청에 따라 크랩킹·피닉스·하늘 3장의 완성본을 사이트의 1기 등장인물 이미지로 연결했다.

## 결과

- crab-king-anime-retouch-v1.png: 크랩킹. 공식 설정화 왼쪽 정면 기준.
- phoenix-anime-retouch-v1.png: 피닉스. 공식 설정화 가운데 정면 기준.
- sora-anime-retouch-v1.png: 하늘. 공식 설정화 왼쪽 정면 기준.

모두 1024x1536 RGBA PNG이며 전신·양발을 실제 확인했다. 투명 배경이 있는 PNG를 흰 배경에 합성하여 육안 확인했다. `*-white-preview.jpg`는 보기용 흰 배경 합성본이다. 사용한 전체 프롬프트는 prompts.json에 있다. 핵심 지시: 원래 정면 포즈·얼굴 정체성·복장·색상·비율을 보존하고 선과 2단계 셀 채색을 정리하며 다른 뷰·글자를 제거하고 전신 단독 투명 배경으로 출력.

공식 원본 페이지: https://www.beyblade-fc.com/posts/drawn/hunren

## 게오르그 고화질 원본 조사

https://onlyhdwallpapers.com/anime-character-klaus 에서 1600x1200 공식 홍보 그림 재게시본을 다운로드하고 육안 확인했다. klaus-official-promo-1600-upper-body.jpg 로 보존했다. 기존 704x528 홍보 그림보다 크고 선명하지만 하체가 잘린 상반신 구도이므로 고화질 전신 확보로 세지 않는다. PNG 재게시·위키·영문 및 일본어 검색에서도 더 선명한 전신 원본을 확보하지 못했다.
