"use client";

import { useState } from "react";
import OptionGroup from "./OptionGroup";
import { DateField, MoneyField, ResultCard, parseMoney } from "./fields";
import { formatKoreanDate, formatWon, parseDate } from "@/lib/date";
import { LEAVE_RULES, calcMaternityLeave, maxPreDays, type BirthType } from "@/lib/maternity-leave";

const kd = (iso: string) => formatKoreanDate(parseDate(iso)!);

export default function MaternityLeaveCalculator() {
  const [type, setType] = useState<BirthType>("single");
  const [due, setDue] = useState("");
  const [pre, setPre] = useState(String(maxPreDays("single")));
  const [wage, setWage] = useState("");
  const [company, setCompany] = useState<"priority" | "large">("priority");

  const rule = LEAVE_RULES[type];
  const preNum = parseMoney(pre);
  const wageNum = parseMoney(wage);
  const r =
    due && preNum !== null
      ? calcMaternityLeave({
          type,
          dueDate: due,
          preDays: preNum,
          monthlyWage: wageNum !== null ? wageNum * 10_000 : 0,
          priorityCompany: company === "priority",
        })
      : null;

  return (
    <section className="rounded-2xl border border-border-soft bg-card p-5 shadow-sm">
      <OptionGroup
        label="출산 유형"
        options={[
          { value: "single", label: "한 명 (90일)" },
          { value: "preterm", label: "미숙아 (100일)" },
          { value: "multiple", label: "쌍둥이 이상 (120일)" },
        ]}
        value={type}
        onChange={(v) => {
          setType(v);
          setPre(String(maxPreDays(v)));
        }}
      />
      <DateField label="출산(예정)일" value={due} onChange={setDue} />
      <MoneyField
        label="출산 전에 쓸 일수"
        hint={`0~${maxPreDays(type)}일이면 출산 후 ${rule.postMinDays}일 확보`}
        unit="일"
        value={pre}
        onChange={setPre}
        placeholder={String(maxPreDays(type))}
      />
      <MoneyField
        label="월 통상임금"
        hint="급여까지 보려면 입력 (선택)"
        unit="만원"
        value={wage}
        onChange={setWage}
        placeholder="300"
      />
      <OptionGroup
        label="회사 규모"
        options={[
          { value: "priority", label: "우선지원 대상기업" },
          { value: "large", label: "그 밖의 기업" },
        ]}
        value={company}
        onChange={setCompany}
      />

      {!due && <p className="text-sm text-muted">출산(예정)일을 넣으면 바로 계산됩니다.</p>}
      {due && !r && (
        <p className="text-sm text-red-600 dark:text-red-400">
          출산 전 일수는 0일 이상, 전체 휴가 일수({rule.totalDays}일)보다 적어야 합니다.
        </p>
      )}

      {r && (
        <ResultCard title={`출산전후휴가 ${r.totalDays}일`}>
          <p className="text-2xl font-extrabold text-accent-strong">
            {kd(r.start)} ~ {kd(r.end)}
          </p>
          <p className="mt-1 text-[15px]">복귀일 {kd(r.returnDate)}</p>
          {!r.postOk && (
            <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700 dark:bg-red-950 dark:text-red-300">
              출산 후 휴가가 {r.postDays}일로, 법이 정한 {rule.postMinDays}일에 못 미칩니다. 출산 전
              일수를 {maxPreDays(type)}일 이하로 줄이세요.
            </p>
          )}
          <dl className="mt-4 space-y-1.5 border-t border-border-soft pt-4 text-[15px]">
            <div className="flex justify-between">
              <dt className="text-muted">출산(예정)일 다음 날부터</dt>
              <dd className="font-bold">{r.postDays}일</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">급여 신청 기한</dt>
              <dd className="font-bold">{kd(r.claimDeadline)}까지</dd>
            </div>
          </dl>

          {r.pay && (
            <dl className="mt-4 space-y-1.5 border-t border-border-soft pt-4 text-[15px]">
              <div className="flex justify-between">
                <dt className="text-muted">최초 {rule.employerPaidDays}일 (통상임금 전액)</dt>
                <dd className="font-bold">{formatWon(r.pay.paidPeriod)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">
                  나머지 {r.pay.restDays}일 (상한 {formatWon(r.pay.restCap)})
                </dt>
                <dd className="font-bold">{formatWon(r.pay.restPeriod)}</dd>
              </div>
              <div className="flex justify-between border-t border-border-soft pt-2">
                <dt className="font-bold">휴가 기간 받는 금액</dt>
                <dd className="text-lg font-extrabold text-accent-strong">{formatWon(r.pay.total)}</dd>
              </div>
              <div className="flex justify-between text-sm text-muted">
                <dt>고용보험 {formatWon(r.pay.fromInsurance)}</dt>
                <dd>회사 {formatWon(r.pay.fromEmployer)}</dd>
              </div>
            </dl>
          )}

          <p className="mt-4 border-t border-border-soft pt-4 text-sm leading-relaxed text-muted">
            2026년 상한액 고시 기준이며, 하루 통상임금은 월 통상임금을 30으로 나눠 어림했습니다.
            실제 출산일이 예정일과 다르면 출산 후 일수가 달라지고, 급여는 고용센터 심사로
            확정됩니다.
          </p>
        </ResultCard>
      )}
    </section>
  );
}
