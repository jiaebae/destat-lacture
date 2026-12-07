# DESTAT — 블록체인 설문조사

## 제출 URL
- GitHub: https://github.com/jiaebae/destat-lacture
- UI: https://destat-ui-eight.vercel.app
- Kairos SurveyFactory: 배포 주소 등록 필요 (지갑 주소와 다릅니다)

## 구성
- `contracts/`: SurveyFactory와 Survey Solidity 계약
- `ignition/modules/SurveyFactory.ts`: Factory 배포 모듈
- `destat-ui/`: React Router UI와 서버 API
- `destat-ui/db/migration/`: Supabase PostgreSQL 마이그레이션

## 구현 기능
- 지갑을 연결해 설문 계약 생성, 이미지와 메타데이터 저장
- All Survey 목록, 설문 응답 제출과 결과 집계
- 실제 DB 통계 대시보드와 일별 Cron 집계
- 이미지 업로드는 지갑 서명을 서버에서 검증
- Live Chat은 화면 미리보기이며 실시간 메시징은 연결하지 않음

## 실행
```sh
npm ci
npx hardhat node
npx hardhat ignition deploy ignition/modules/SurveyFactory.ts --network localhost
cd destat-ui
npm ci
npm run dev
```
로컬 배포 시 Hardhat 설정에 localhost HTTP 네트워크를 추가하거나 실행 중인 로컬 노드에 대응하는 네트워크를 사용합니다.

## Kairos 배포
```sh
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
npx hardhat ignition deploy ignition/modules/SurveyFactory.ts --network kairos
```
배포가 완료되면 UI의 환경변수 `VITE_CHAIN_ID=1001`, `VITE_RPC_URL=https://public-en-kairos.node.kaia.io`, `VITE_SURVEY_FACTORY=배포한 계약 주소`를 설정하고 다시 배포합니다.
현재 UI 배포는 완료됐지만 Kairos 계약 배포는 지갑 서명 오류로 미완료입니다. 외부 환경에서 설문 생성·응답을 사용하려면 이 설정을 완료해야 합니다.

## 환경변수
`destat-ui/.env.example`을 참고합니다. `DATABASE_URL`과 Supabase 서버 키는 Vercel 서버 환경변수에만 저장하고 Git 또는 클라이언트 번들에 넣지 않습니다.
