import type { Metadata } from "next";
import CalcGuides from "@/components/CalcGuides";
import NextStep from "@/components/NextStep";
import RelatedTools from "@/components/RelatedTools";
import Link from "@/components/AppLink";
import MaternityLeaveCalculator from "@/components/MaternityLeaveCalculator";
import AdSlot from "@/components/AdSlot";
import CalcNotes from "@/components/CalcNotes";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { jsonLdScript } from "@/lib/json-ld";
import { formatWon } from "@/lib/date";
import { CAP_NOTICE, LEAVE_RULES, maxPreDays, type BirthType } from "@/lib/maternity-leave";

export const metadata: Metadata = {
  title: "출산휴가 계산기 — 예정일로 출산전후휴가 기간·급여 계산",
  description:
    "출산예정일을 넣으면 출산전후휴가 시작일·종료일·복귀일과 출산 후 45일 확보 여부를 계산합니다. 월 통상임금을 넣으면 고용보험 상한액을 반영한 휴가 기간 급여와 신청 기한까지 보여 줍니다.",
  alternates: { canonical: "/calc/maternity-leave" },
};

const won = (n: number) => formatWon(n);
const S = LEAVE_RULES.single;
const M = LEAVE_RULES.multiple;

const faq = [
  {
    q: "출산휴가는 언제부터 쓸 수 있나요?",
    a: `출산전후휴가는 출산 전과 후를 합쳐 ${S.totalDays}일이고, 출산 후에 ${S.postMinDays}일 이상이 남아야 합니다. 그래서 출산일을 빼고 계산하면 출산예정일 ${maxPreDays("single")}일 전부터 시작하는 것이 가장 이른 시점입니다. 쌍둥이 이상이면 ${M.totalDays}일 중 출산 후 ${M.postMinDays}일 이상이라 예정일 ${maxPreDays("multiple")}일 전부터입니다.`,
  },
  {
    q: "출산휴가 급여는 얼마인가요?",
    a: `최초 ${S.employerPaidDays}일(쌍둥이 이상 ${M.employerPaidDays}일)은 유급이라 통상임금을 그대로 받고, 나머지 기간은 고용보험이 통상임금을 지급하되 상한이 있습니다. 2027년 고시 기준 상한은 ${S.totalDays}일에 ${won(S.cap)}이며 기간이 짧으면 일수로 계산합니다. 월 통상임금 300만원이면 90일 동안 약 825만원입니다.`,
  },
  {
    q: "대기업과 중소기업은 무엇이 다른가요?",
    a: `받는 사람 기준 총액은 같고 내는 쪽이 다릅니다. 우선지원 대상기업은 고용보험이 휴가 기간 전체를 상한까지 지급하고 회사는 최초 ${S.employerPaidDays}일의 차액만 냅니다. 그 밖의 기업은 최초 ${S.employerPaidDays}일을 회사가 내고 고용보험은 나머지 30일분만 지급합니다.`,
  },
  {
    q: "예정일보다 늦게 태어나면 어떻게 되나요?",
    a: `출산이 늦어지면 출산 전에 쓴 일수가 늘어나 출산 후 일수가 ${S.postMinDays}일에 못 미칠 수 있습니다. 법은 출산 후 ${S.postMinDays}일 이상을 보장하도록 정하고 있으니, 예정일이 지나면 회사와 고용센터에 휴가 연장과 급여 처리를 확인하세요.`,
  },
  {
    q: "급여는 언제까지 신청해야 하나요?",
    a: "휴가를 시작한 날 이후 1개월부터 휴가가 끝난 날 이후 12개월 이내에 신청해야 합니다. 우선지원 대상기업이 아니면 휴가 시작 후 60일(쌍둥이 이상 75일)이 지난 날을 시작일로 봅니다. 신청은 고용24에서 합니다.",
  },
];

const ROWS: BirthType[] = ["single", "preterm", "multiple"];

export default function MaternityLeavePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        mainEntity: faq.map(({ q, a }) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "출산휴가 계산기" },
        ],
      },
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }}
      />
      <h1 className="mb-2 text-2xl font-extrabold">출산휴가 계산기</h1>
      <p className="mb-6 text-muted">
        출산(예정)일을 넣으면 출산전후휴가를 언제 시작해 언제 끝나는지, 출산 후 일수가
        법정 기준을 채우는지 계산합니다. 월 통상임금을 넣으면 휴가 기간에 받는 금액도
        함께 보여 줍니다.
      </p>
      <MaternityLeaveCalculator />

      <AdSlot slot="maternity-leave-below-tool" />

      <NextStep calc="/calc/maternity-leave" />

      <section className="mt-10 space-y-4 text-[15px] leading-relaxed">
        <h2 className="text-xl font-bold">출산 유형별 휴가 일수와 급여 상한</h2>
        <div className="overflow-x-auto rounded-xl border border-border-soft">
          <table className="w-full text-left text-[15px]">
            <thead className="bg-border-soft/40">
              <tr>
                <th className="px-4 py-2 font-bold">구분</th>
                <th className="px-4 py-2 font-bold">휴가 · 출산 후 최소</th>
                <th className="px-4 py-2 font-bold">고용보험 상한</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((k) => {
                const r = LEAVE_RULES[k];
                return (
                  <tr key={k} className="border-t border-border-soft">
                    <th className="px-4 py-2 font-bold">{r.label}</th>
                    <td className="px-4 py-2">
                      {r.totalDays}일 · {r.postMinDays}일
                    </td>
                    <td className="px-4 py-2">{won(r.cap)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted">
          근로기준법 제74조, 출산전후휴가 급여등 상한액 고시({CAP_NOTICE}, 2027년 12월 31일까지
          효력). 2026년 상한(90일 660만원)보다 올랐고, 휴가 중에 해가 바뀐 경우 2027년 1월 1일
          이후분부터 새 상한을 적용합니다. 상한은 휴가 기간 전체 기준이며 지급 기간이 짧으면 일수로 계산합니다.
        </p>

        <h2 className="mt-8 text-xl font-bold">휴가를 언제 시작할지가 핵심입니다</h2>
        <p>
          출산전후휴가는 날짜가 이어지는 {S.totalDays}일입니다. 주말과 공휴일도 일수에 들어가므로,
          일찍 시작할수록 출산 후에 쉴 수 있는 날이 줄어듭니다. 법은 출산 후 {S.postMinDays}일
          이상을 남기도록 정하고 있어, 출산 전에 쓸 수 있는 날은 사실상 {maxPreDays("single")}일이
          한도입니다.
        </p>
        <p>
          이 계산기는 출산일 당일을 출산 후 일수에서 빼고 셉니다. 어느 쪽으로 세더라도 법정
          기준을 채우도록 보수적으로 잡은 것입니다. 실제 출산일은 예정일과 다를 수 있으니,
          출산 전 일수를 한도보다 며칠 적게 잡아 두면 여유가 생깁니다.
        </p>

        {/* 두 번째 광고 자리 — 해설 끝, 자주 묻는 질문 앞 */}
        <AdSlot slot="calc-mid" />

        <h2 className="mt-8 text-xl font-bold">자주 묻는 질문</h2>
        <dl className="space-y-4">
          {faq.map(({ q, a }) => (
            <div
              key={q}
              className="rounded-xl border border-border-soft bg-card p-4 shadow-sm"
            >
              <dt className="font-bold">
                <span className="text-accent">Q.</span> {q}
              </dt>
              <dd className="mt-2 text-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <CalcNotes
        updated="2027-01-01"
        basis={[
          {
            law: "근로기준법 제74조 제1항 (출산전후휴가)",
            detail:
              "출산 전과 후를 통하여 90일(미숙아 100일, 한 번에 둘 이상 임신한 경우 120일)의 휴가를 주어야 하고, 출산 후에 45일(둘 이상 임신한 경우 60일) 이상이 배정되어야 합니다.",
          },
          {
            law: "근로기준법 제74조 제4항 (유급 기간)",
            detail:
              "휴가 중 최초 60일(둘 이상 임신한 경우 75일)은 유급입니다. 고용보험에서 출산전후휴가 급여가 지급되면 그 금액만큼 사업주의 지급 책임이 줄어듭니다.",
          },
          {
            law: "고용보험법 제75조 · 제76조",
            detail:
              "휴가가 끝난 날 이전에 피보험 단위기간이 180일 이상이어야 하고, 휴가가 끝난 날 이후 12개월 이내에 신청합니다. 우선지원 대상기업이 아니면 60일(75일)을 넘는 일수만 30일(미숙아 40일, 둘 이상 임신 45일) 한도로 지급합니다.",
          },
          {
            law: `출산전후휴가 급여등 상한액 고시 (${CAP_NOTICE})`,
            detail: `90일 ${won(S.cap)}, 미숙아 100일 ${won(LEAVE_RULES.preterm.cap)}, 둘 이상 임신 120일 ${won(M.cap)}. 지급 기간이 짧으면 일수로 계산합니다. 2027년 12월 31일까지 효력이 있는 고시라 해가 바뀌면 달라질 수 있습니다.`,
          },
        ]}
        note="하루 통상임금은 월 통상임금을 30으로 나눠 어림했고, 하한액과 유산·사산휴가, 나눠 쓰는 경우는 계산하지 않습니다. 우선지원 대상기업 해당 여부는 회사 인사 담당자나 고용센터에서 확인하세요."
        examples={[
          {
            title: "예정일 2027년 3월 15일 · 한 명 · 44일 전부터",
            steps: [
              "시작일 = 3월 15일 − 44일 = 1월 30일",
              "종료일 = 시작일 + 89일 = 4월 29일",
              "출산 후 = 3월 16일 ~ 4월 29일 = 45일",
            ],
            result: "1월 30일 ~ 4월 29일, 복귀일 4월 30일, 급여 신청은 2028년 4월 29일까지",
          },
          {
            title: "월 통상임금 300만원 · 한 명",
            steps: [
              "최초 60일 = 300만 ÷ 30 × 60 = 600만원",
              "나머지 30일 = 300만원이지만 상한 225만원 적용",
              "합계 = 600만 + 225만",
            ],
            result: "90일 동안 825만원 (우선지원 대상기업이면 고용보험 675만 + 회사 150만)",
          },
          {
            title: "월 통상임금 200만원 · 한 명",
            steps: ["하루 통상임금이 상한보다 낮음", "90일 전부 통상임금 그대로"],
            result: "90일 동안 600만원",
          },
        ]}
        pitfalls={[
          {
            heading: "주말과 공휴일도 휴가 일수에 들어갑니다",
            body:
              "90일은 근무일이 아니라 달력 날짜입니다. 연차처럼 쉬는 날을 빼고 세지 않습니다.",
          },
          {
            heading: "통상임금이 높으면 마지막 30일은 줄어듭니다",
            body:
              "최초 60일은 통상임금을 그대로 받지만 나머지 기간은 고용보험 상한이 적용됩니다. 월 통상임금이 225만원을 넘으면 마지막 30일분은 225만원입니다.",
          },
          {
            heading: "급여는 저절로 나오지 않습니다",
            body:
              "고용보험 급여는 본인이 신청해야 하고, 휴가가 끝난 날부터 12개월이 지나면 받을 수 없습니다.",
          },
        ]}
        sources={[
          { label: "근로기준법 제74조 (국가법령정보센터)", href: "https://www.law.go.kr/법령/근로기준법/제74조" },
          { label: "고용보험법 제75조 (국가법령정보센터)", href: "https://www.law.go.kr/법령/고용보험법/제75조" },
          {
            label: "출산전후휴가 급여등 상한액 고시 (고용노동부 고시 제2026-118호)",
            href: "https://www.moel.go.kr/info/lawinfo/instruction/view.do?bbs_seq=20261201811",
          },
        ]}
      />

      <section className="mt-10 rounded-2xl border border-border-soft bg-card p-5">
        <h2 className="mb-3 font-bold">함께 확인하세요</h2>
        <ul className="space-y-2 text-[15px]">
          <li>
            <Link href="/guide/maternity-leave-guide" className="text-accent underline-offset-4 hover:underline">
              출산휴가 총정리 가이드 →
            </Link>
          </li>
          <li>
            <Link href="/calc/parental-leave" className="text-accent underline-offset-4 hover:underline">
              육아휴직급여 계산기 →
            </Link>
          </li>
        </ul>
      </section>
      <CalcGuides calcHref="/calc/maternity-leave" />
      <RelatedTools calc="/calc/maternity-leave" />
    </div>
  );
}
