# fal 이미지 모델 가성비 테스트

> 작성일: 2026-12-02 · 목적: 저녁식사 레시피 썸네일을 더 싸고 좋은 AI 이미지 모델로 다시 만들기

> ⚠️ **진행 상태: 이미지 생성 전 (준비 완료)**
> 이 PC에 fal API 키(`FAL_KEY`)가 설정되지 않아 아직 실제 이미지는 만들지 않았습니다.
> 아래 내용은 **모델 조사 결과와 테스트 계획**이며, 결과 칸은 생성 후 채웁니다.

---

## 1. 후보 모델 (텍스트 → 이미지)

| 모델 | fal 엔드포인트 | 과금 | 1장 가격 (1024×1024) | 한 줄 평 |
|---|---|---|---|---|
| **Z-Image Turbo** | `fal-ai/z-image/turbo` | $0.005 / MP | 약 $0.005 (약 7원) | 싸고 빠르면서 실사 품질이 좋음 — **1순위** |
| **Seedream 5.0 Lite** | `fal-ai/bytedance/seedream/v5/lite/text-to-image` | $0.035 / 장 | $0.035 (약 49원) | 디테일·색감이 한 단계 위, 최종본용 |
| **FLUX.1 schnell** | `fal-ai/flux/schnell` | $0.003 / MP | 약 $0.003 (약 4원) | 최저가, 시안·테스트용 |

**참고 — 썸네일에 한글 글자를 넣어야 할 때**

| 모델 | 1장 가격 | 비고 |
|---|---|---|
| GPT Image 2 (medium) | 약 $0.053 | 글자 렌더링이 우수함 |
| Nano Banana 2 (1K) | 약 $0.08 | 글자·구도가 안정적 |

> 💡 글자는 이미지를 만든 뒤 따로 얹는 편이 더 싸고 깔끔합니다.

---

## 2. 테스트 ① 가정식 백반 썸네일 다시 만들기

- **대상**: 소고기 무국 · 시금치나물 · 감자조림 · 제육볶음 (기존: `image/*.png`, Nano Banana로 생성)
- **스크립트**: [`generate_thumbnails.ps1`](generate_thumbnails.ps1)
- **저장 위치**: `week-2/thumbnails/<모델명>/`
- **공통 스타일**: 정사각형, 45도 각도, 나무 식탁 위 한식 그릇, 자연광, 글자 없음

| 모델 | 장수 | 예상 비용 |
|---|---|---|
| Z-Image Turbo | 4 | 약 $0.021 (약 30원) |
| Seedream 5.0 Lite | 4 | $0.14 (약 196원) |
| FLUX.1 schnell | 4 | 약 $0.013 (약 18원) |
| **합계** | **12** | **약 $0.17 (약 245원)** |

### 결과

| 메뉴 | Z-Image Turbo | Seedream 5.0 Lite | FLUX.1 schnell |
|---|---|---|---|
| 소고기 무국 | _(생성 전)_ | _(생성 전)_ | _(생성 전)_ |
| 시금치나물 | _(생성 전)_ | _(생성 전)_ | _(생성 전)_ |
| 감자조림 | _(생성 전)_ | _(생성 전)_ | _(생성 전)_ |
| 제육볶음 | _(생성 전)_ | _(생성 전)_ | _(생성 전)_ |

---

## 3. 테스트 ② 식혜 + 김밥 + 김치 한 상 비교

- **프롬프트 요지**: 단면이 보이는 김밥 한 접시, 배추김치 한 종지, 밥알이 뜬 식혜 한 잔, 나무 식탁, 자연광
- **스크립트**: [`generate_compare.ps1`](generate_compare.ps1)
- **저장 위치**: `week-2/compare/`
- **예상 비용**: 3장 약 $0.043 (약 60원)

### 비교 기준과 결과

| 기준 | Z-Image Turbo | Seedream 5.0 Lite | FLUX.1 schnell |
|---|---|---|---|
| 세 음식이 모두 정확히 나왔나 | | | |
| 식혜 표현 (밥알·색) | | | |
| 김밥 단면 디테일 | | | |
| 실사 느낌·식감 | | | |
| 생성 시간 | | | |
| 1장 가격 | 약 $0.005 | $0.035 | 약 $0.003 |
| **종합** | | | |

---

## 4. 테스트 ③ 김치 → 백김치로 바꾸기 (이미지 편집)

- **원본**: Muse로 만든 식혜·김밥·김치 사진 *(아직 작업 폴더에 없음 — `week-2`에 넣어 주세요)*

| 순위 | 모델 | 1장 가격 | 특징 |
|---|---|---|---|
| 1 | **Qwen Image Edit** | 약 $0.021 (약 30원) | 가장 쌈, 부분 수정·원본 유지가 강함 — **먼저 시도** |
| 2 | FLUX 3 Image Edit | 약 $0.048 (약 67원) | 원본 유지력이 좋음, Qwen 결과가 어색할 때 대안 |
| 3 | Nano Banana 2 (edit) | 약 $0.08 (약 112원) | 품질이 가장 안정적이지만 비쌈 |

**프롬프트 예시**

```text
Replace the red kimchi in the small bowl with baek-kimchi (white kimchi:
pale napa cabbage in clear brine, with thin strips of red date, pear and chives).
Keep everything else — gimbap, sikhye, table, lighting, composition — exactly the same.
```

> 💡 "백김치"만 쓰면 모델이 모를 수 있으므로 **하얀 배추, 맑은 국물, 대추·배 채**처럼 생김새를 풀어 쓰기.

---

## 5. 실행 방법

1. [fal 대시보드](https://fal.ai/dashboard/keys)에서 API 키 발급
2. 사용자 환경변수로 등록 (`여기에_키`를 실제 키로 교체)
   ```powershell
   [Environment]::SetEnvironmentVariable('FAL_KEY', '여기에_키', 'User')
   ```
3. 스크립트 실행
   ```powershell
   .\week-2\generate_thumbnails.ps1
   .\week-2\generate_compare.ps1
   ```

---

## 6. 주의사항

- 가격은 2026년 10~12월 기준 외부 정리 사이트의 값이라 출처마다 조금씩 다릅니다. 실행 전에 각 fal 모델 페이지에서 확인하세요.
- 원화는 1달러 = 1,400원 기준 대략 계산입니다.
- 실제 청구 금액은 [fal 사용량 페이지](https://fal.ai/dashboard/usage)에서 확인하세요.

## 출처

- [10 Best Text-to-Image APIs In 2026 (fal)](https://fal.ai/learn/tools/best-text-to-image-apis-2026)
- [fal.ai Pricing (Nov 2026) – teamday](https://www.teamday.ai/blog/fal-ai-pricing-2026)
- [fal.ai Pricing Calculator – ByteCosts](https://bytecosts.com/tools/fal-pricing/)
- [Z-Image Turbo API (fal)](https://fal.ai/models/fal-ai/z-image/turbo/api)
- [Seedream 5.0 Lite API (fal)](https://fal.ai/models/fal-ai/bytedance/seedream/v5/lite/text-to-image/api)
- [fal image generation API pricing (2026) – developersdigest](https://www.developersdigest.tech/models/image-generation/fal)
- [Image editing API pricing on fal.ai (Nov 2026) – tryabracadabra](https://tryabracadabra.com/ai-pricing/models/fal-image-editing-photo-restoration/)
- [FLUX Image Generation API (fal)](https://fal.ai/learn/tools/flux-image-generation-api)
