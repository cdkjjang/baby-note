// 출산전후휴가 기간·급여 계산
//
// [근거 — 원문 확인 2026-12-19]
//  - 근로기준법 제74조 제1항: 90일(미숙아 100일, 다태아 120일), 출산 후 45일(다태아 60일) 이상
//  - 근로기준법 제74조 제4항: 최초 60일(다태아 75일)은 유급 — 고용보험 급여가 나온 금액만큼 사업주 책임 면제
//  - 고용보험법 제75조: 휴가가 끝난 날 이후 12개월 이내 신청
//  - 고용보험법 제76조 제1항 제1호: 우선지원 대상기업이 아니면 60일(75일)을 넘는 일수만
//    (30일, 미숙아 40일, 다태아 45일 한도) 고용보험이 지급
//  - 출산전후휴가 급여등 상한액 고시(고용노동부고시 제2026-118호, 2027-01-01 시행, 2027-12-31까지 효력)
//    90일 675만원 / 미숙아 100일 750만원 / 다태아 120일 900만원, 기간이 짧으면 일수로 계산
//    적용례: 시행 당시 지급기간 중이면 2027-01-01 이후분부터 새 상한으로 일할 계산 (원문 확인 2027-01-01)
//
// [매년 갱신] 상한액 고시는 유효기간이 연말까지다. 새 고시가 나오면 LEAVE_RULES의 cap과
//   리터럴 고정 테스트, 계산기 페이지 해설을 함께 고칠 것.
//
// [계산하지 않는 것]
//  - 하한액(최저임금 기준), 유산·사산휴가, 분할 사용(제74조 제2항)
//  - 통상임금 일액의 정확한 산정 — 월 통상임금 ÷ 30으로 어림한다

import { addMonths, daysBetween, formatDate, parseDate } from "./date";

export type BirthType = "single" | "preterm" | "multiple";

export const LEAVE_RULES: Record<
  BirthType,
  { label: string; totalDays: number; postMinDays: number; employerPaidDays: number; cap: number }
> = {
  single: { label: "한 명 출산", totalDays: 90, postMinDays: 45, employerPaidDays: 60, cap: 6_750_000 },
  preterm: { label: "미숙아 출산", totalDays: 100, postMinDays: 45, employerPaidDays: 60, cap: 7_500_000 },
  multiple: { label: "쌍둥이 이상", totalDays: 120, postMinDays: 60, employerPaidDays: 75, cap: 9_000_000 },
};

/** 고시 기준일 표기용 */
export const CAP_NOTICE = "고용노동부고시 제2026-118호";
export const CAP_VALID_UNTIL = "2027-12-31";

const DAY = 86_400_000;
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);

/** 출산일을 빼고도 출산 후 최소 일수가 남도록 하는, 출산 전 최대 사용 일수 */
export function maxPreDays(type: BirthType): number {
  const r = LEAVE_RULES[type];
  return r.totalDays - r.postMinDays - 1;
}

export interface MaternityLeaveInput {
  type: BirthType;
  /** 출산(예정)일 YYYY-MM-DD */
  dueDate: string;
  /** 출산(예정)일 전에 쓰는 일수 */
  preDays: number;
  /** 월 통상임금(원). 0이면 급여는 계산하지 않는다 */
  monthlyWage: number;
  /** 우선지원 대상기업 여부 */
  priorityCompany: boolean;
}

export interface MaternityLeaveResult {
  totalDays: number;
  start: string;
  end: string;
  returnDate: string;
  /** 출산(예정)일 다음 날부터 휴가 끝까지 */
  postDays: number;
  postOk: boolean;
  /** 급여 신청 기한 (휴가가 끝난 날부터 12개월) */
  claimDeadline: string;
  pay: {
    /** 유급 의무 기간(60일·75일) 통상임금 */
    paidPeriod: number;
    /** 나머지 기간 고용보험 급여 (상한 적용) */
    restPeriod: number;
    restDays: number;
    restCap: number;
    total: number;
    /** 고용보험이 내는 금액 / 회사가 내는 금액 */
    fromInsurance: number;
    fromEmployer: number;
  } | null;
}

export function calcMaternityLeave(input: MaternityLeaveInput): MaternityLeaveResult | null {
  const due = parseDate(input.dueDate);
  const rule = LEAVE_RULES[input.type];
  if (!due || !rule) return null;
  const pre = Math.round(input.preDays);
  if (!Number.isFinite(pre) || pre < 0 || pre >= rule.totalDays) return null;

  const start = addDays(due, -pre);
  const end = addDays(start, rule.totalDays - 1);
  const postDays = daysBetween(due, end);

  let pay: MaternityLeaveResult["pay"] = null;
  if (Number.isFinite(input.monthlyWage) && input.monthlyWage > 0) {
    const daily = input.monthlyWage / 30;
    const restDays = rule.totalDays - rule.employerPaidDays;
    const capDaily = rule.cap / rule.totalDays;
    const restCap = Math.floor(capDaily * restDays);
    const paidPeriod = Math.round(daily * rule.employerPaidDays);
    const restPeriod = Math.min(Math.round(daily * restDays), restCap);
    const insuranceInPaid = input.priorityCompany
      ? Math.min(paidPeriod, Math.floor(capDaily * rule.employerPaidDays))
      : 0;
    pay = {
      paidPeriod,
      restPeriod,
      restDays,
      restCap,
      total: paidPeriod + restPeriod,
      fromInsurance: insuranceInPaid + restPeriod,
      fromEmployer: paidPeriod - insuranceInPaid,
    };
  }

  return {
    totalDays: rule.totalDays,
    start: formatDate(start),
    end: formatDate(end),
    returnDate: formatDate(addDays(end, 1)),
    postDays,
    postOk: postDays >= rule.postMinDays,
    claimDeadline: formatDate(addMonths(end, 12)),
    pay,
  };
}
