import { describe, expect, it } from "vitest";
import { LEAVE_RULES, calcMaternityLeave, maxPreDays } from "./maternity-leave";

describe("근로기준법 제74조·상한액 고시 — 리터럴 고정", () => {
  it("기간과 상한액", () => {
    expect(LEAVE_RULES.single).toMatchObject({ totalDays: 90, postMinDays: 45, employerPaidDays: 60, cap: 6_600_000 });
    expect(LEAVE_RULES.preterm).toMatchObject({ totalDays: 100, postMinDays: 45, employerPaidDays: 60, cap: 7_333_330 });
    expect(LEAVE_RULES.multiple).toMatchObject({ totalDays: 120, postMinDays: 60, employerPaidDays: 75, cap: 8_800_000 });
  });

  it("출산 전 최대 사용 일수 (출산일 제외하고 출산 후 최소 일수 확보)", () => {
    expect([maxPreDays("single"), maxPreDays("preterm"), maxPreDays("multiple")]).toEqual([44, 54, 59]);
  });
});

describe("휴가 날짜", () => {
  it("예정일 2027-03-15, 44일 전부터 → 1/30 시작, 4/29 종료, 출산 후 45일", () => {
    const r = calcMaternityLeave({ type: "single", dueDate: "2027-03-15", preDays: 44, monthlyWage: 0, priorityCompany: true })!;
    expect(r).toMatchObject({
      start: "2027-01-30",
      end: "2027-04-29",
      returnDate: "2027-04-30",
      postDays: 45,
      postOk: true,
      claimDeadline: "2028-04-29",
      pay: null,
    });
  });

  it("출산 전에 너무 많이 쓰면 출산 후 45일이 모자란다", () => {
    const r = calcMaternityLeave({ type: "single", dueDate: "2027-03-15", preDays: 50, monthlyWage: 0, priorityCompany: true })!;
    expect(r.postDays).toBe(39);
    expect(r.postOk).toBe(false);
  });

  it("다태아 120일, 59일 전부터 → 출산 후 60일", () => {
    const r = calcMaternityLeave({ type: "multiple", dueDate: "2027-03-15", preDays: 59, monthlyWage: 0, priorityCompany: true })!;
    expect(r).toMatchObject({ start: "2027-01-15", end: "2027-05-14", postDays: 60, postOk: true });
  });

  it("잘못된 입력은 null", () => {
    expect(calcMaternityLeave({ type: "single", dueDate: "2027-02-30", preDays: 0, monthlyWage: 0, priorityCompany: true })).toBeNull();
    expect(calcMaternityLeave({ type: "single", dueDate: "2027-03-15", preDays: 90, monthlyWage: 0, priorityCompany: true })).toBeNull();
  });
});

describe("급여", () => {
  const base = { type: "single" as const, dueDate: "2027-03-15", preDays: 44 };

  it("월 300만원 — 60일 통상임금 600만 + 30일 상한 220만 = 820만", () => {
    const r = calcMaternityLeave({ ...base, monthlyWage: 3_000_000, priorityCompany: true })!.pay!;
    expect(r).toMatchObject({ paidPeriod: 6_000_000, restPeriod: 2_200_000, restCap: 2_200_000, total: 8_200_000 });
    // 우선지원 대상기업: 고용보험 660만(90일 상한), 회사 160만
    expect(r).toMatchObject({ fromInsurance: 6_600_000, fromEmployer: 1_600_000 });
  });

  it("같은 조건, 대기업 — 받는 총액은 같고 내는 쪽만 달라진다", () => {
    const r = calcMaternityLeave({ ...base, monthlyWage: 3_000_000, priorityCompany: false })!.pay!;
    expect(r).toMatchObject({ total: 8_200_000, fromInsurance: 2_200_000, fromEmployer: 6_000_000 });
  });

  it("월 200만원 — 상한에 걸리지 않아 90일 전부 통상임금", () => {
    const r = calcMaternityLeave({ ...base, monthlyWage: 2_000_000, priorityCompany: true })!.pay!;
    expect(r).toMatchObject({ total: 6_000_000, fromInsurance: 6_000_000, fromEmployer: 0 });
  });

  it("미숙아 40일분 상한 2,933,332원 · 다태아 45일분 상한 330만원", () => {
    const p = calcMaternityLeave({ type: "preterm", dueDate: "2027-03-15", preDays: 0, monthlyWage: 4_000_000, priorityCompany: false })!.pay!;
    expect(p).toMatchObject({ restDays: 40, restCap: 2_933_332, restPeriod: 2_933_332 });
    const m = calcMaternityLeave({ type: "multiple", dueDate: "2027-03-15", preDays: 59, monthlyWage: 4_000_000, priorityCompany: false })!.pay!;
    expect(m).toMatchObject({ restDays: 45, restCap: 3_300_000, paidPeriod: 10_000_000, total: 13_300_000 });
  });
});
