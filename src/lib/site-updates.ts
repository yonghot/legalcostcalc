export interface SiteUpdate {
  id: string;
  date: string;
  title: string;
  body: string;
  commits: readonly string[];
  files: ReadonlyArray<{ path: string; marker: string }>;
  links?: ReadonlyArray<{ label: string; url: string }>;
}

export const SITE_UPDATES: readonly SiteUpdate[] = [
  {
    id: "posted-flat-fees",
    date: "2027-01-02",
    title: "Bankruptcy and divorce: the national pages now start with what law firms post as a flat fee",
    body:
      "We read the prices that 253 law firms post on their own websites, by rules written down before the first price was read, and each price was read a second time. The bankruptcy page starts with the middle of them plus the court fee: about $1,888 for Chapter 7 and $4,863 for Chapter 13. The divorce page does the same for a divorce both spouses agree on, with no minor children: about $1,713. Each page says how many firms and states a figure comes from and what was left out. In the calculator a flat fee is set beside the posted ones.",
    commits: [],
    files: [{ path: "src/components/seo/posted-prices.tsx", marker: "What law firms post as a flat fee" }],
  },
  {
    id: "small-estate-affidavit",
    date: "2027-01-02",
    title: "Small estates: the limit, the wait and the form in each state, with a check",
    body:
      "A new page lists for each state and Washington, D.C. how large an estate can be for the short route around full probate, how long to wait after the death, what happens with a house, where the paper goes, the court fee and the official form. Enter a state, a value and the date of death, and it says how far the estate is under or over the limit that holds for that date, and when the wait ends. For Idaho, North Carolina and Vermont we could not open an official page with the current limit, and the page says so. Alabama, Kentucky, Massachusetts and New Hampshire had no entry before; they now have one on their own pages too.",
    commits: [],
    files: [{ path: "src/app/small-estate-affidavit/page.tsx", marker: "Limit, wait and form in each state" }],
  },
  {
    id: "first-dui-and-will-fees",
    date: "2027-01-02",
    title: "DUI and wills: the national pages now start with the flat fees that lawyers post",
    body:
      "The DUI page starts with the middle of the flat fees posted for a first DUI, about $3,000, and the top fine for a first conviction. Its table now says which license suspension follows a failed test, a refused test and a conviction. The estate planning page starts with a will, about $600, and a living trust, about $2,500, and lists what a probate lawyer may charge in the four states where we have read a law that names it. The state pages on both open the calculator on a flat fee. On the estate planning pages you pick the papers: a will alone, a will with powers of attorney and health care papers, or a living trust package.",
    commits: [],
    files: [{ path: "src/components/seo/probate-fees.tsx", marker: "What a probate lawyer may charge by law" }],
  },
  {
    id: "corrections-2027-01-02",
    date: "2027-01-02",
    title: "Corrections: small estates in New York, Texas, Utah and Washington, D.C., a refused test in Missouri, court fees in Rhode Island and Maryland, and the rule on a reasonable fee",
    body:
      "New York's small estate procedure is closed when the person owned a house or land alone, the state courts' help page says. Our page said it could still be used for the money and belongings. In Texas the small estate affidavit passes a home only to a surviving spouse or minor child. Our page left that out. Utah's courts ask for an estate without a house or land as well, and the page now says so. In Missouri a driver who refused the test has 30 days from the notice to contest the loss of the license in circuit court, and commercial driving stops for 1 year after a first conviction or refusal in a personal car too. The page gave neither. The court fees for a lawsuit and for small claims in Rhode Island are off the site: a law of 2026 appears to have raised them, and we could not open the court's new list. In Washington, D.C. the limit for a small-estate petition at court depends on the date of death: $80,000 from March 21, 2025 and $40,000 for an earlier death, back to April 27, 2001. The page gave only the first. In Maryland the first meeting through a county's lawyer referral service usually costs $35 in Anne Arundel and Baltimore counties and $50 in Montgomery County. The page said about $25 to $40. A Maryland spouse who inherits everything pays no probate fee on an estate of up to $100,000, which the page did not say. The guide to legal fees said that every state has adopted a version of the rule that a fee must be reasonable. California's rule bars an unconscionable or illegal fee instead, and the guide now says that the wording differs.",
    commits: [],
    files: [{ path: "src/data/state-facts.json", marker: "usually $35 in Anne Arundel and Baltimore counties and $50 in Montgomery County" }],
  },
  {
    id: "chapter-7-income-lines",
    date: "2027-01-01",
    title: "Chapter 7: look up your state's income line and compare a household's income with it",
    body:
      "A new page lists the median family income each state's households are compared with in a Chapter 7 case, and a calculator sets an income beside it. Each state's bankruptcy page now shows that state's own lines.",
    commits: [],
    files: [{ path: "src/components/seo/chapter-7-income.tsx", marker: "The income line for Chapter 7 in" }],
  },
  {
    id: "divorce-filing-fee-amounts",
    date: "2027-01-01",
    title: "Divorce pages now start with what it costs to file, as an amount or a range by county",
    body:
      "Many state pages said we had not read the divorce filing fee, or gave a sentence where an amount was expected. Each page now starts with the fee for the whole state, or, where counties differ, the range and the counties it comes from, with a small table of those counties. For Alabama, Alaska, Kentucky, North Carolina, Rhode Island and Vermont no amount is listed, and the page says who sets the fee and who can tell it. Some county figures are deposits, and the page says which. The table of all states can be downloaded as a CSV file.",
    commits: [],
    files: [{ path: "src/components/seo/county-fee-table.tsx", marker: "Filing fee by {unit.toLowerCase()}" }],
  },
  {
    id: "chapter-7-lawyer-fees",
    date: "2027-01-01",
    title: "Bankruptcy: what four courts have said about a Chapter 7 lawyer's fee",
    body:
      "Until now our bankruptcy pages gave no figure for a Chapter 7 lawyer. Four courts have named one in a ruling or a local rule, and the pages for California, Kentucky, Missouri and South Carolina now quote it. In eastern California, for example, lawyers asked $2,411 on average in 20 cases filed around June 1, 2026. The national bankruptcy page lists all four with their dates. Where we have read no court's figure, the page still says so.",
    commits: [],
    files: [{ path: "src/components/seo/chapter-7-lawyer-fees.tsx", marker: "What courts have said about a Chapter 7 lawyer's fee" }],
  },
  {
    id: "official-figures-only",
    date: "2027-01-01",
    title: "The dollar totals are gone; the pages show official fees and rules, and work out your own sum",
    body:
      "The cost totals on this site were worked out from other companies' price guides. They are gone: the low, middle and high totals, the three case sizes, the hourly bands, the case lengths and the charts. In their place are figures read from court, law and agency pages, each with its link and the day it was read, one average hourly lawyer rate for each state from Clio, and a calculator that multiplies the hours you enter by a rate and adds the court fee. The statistics files have new columns: each line is one official figure for one state, with its source and the day it was read. The pages also gain deadlines and limits that were missing: the time to ask for a license hearing after a DUI arrest, New Jersey's DWI surcharge, waiver of divorce court fees, who can file Chapter 13, when a Chapter 7 lawyer is paid, Medicare repayment and fee caps on a settlement, and California's and Florida's probate fee schedules.",
    commits: [],
    files: [{ path: "src/lib/seo/statistics.ts", marker: "export function statisticsRows(" }],
  },
  {
    id: "january-2027-rules",
    date: "2027-01-01",
    title: "Court fees and limits that changed on January 1, 2027 now show the new figure first",
    body:
      "Small claims limits are now $25,000 in Georgia and $15,000 in Wisconsin. In bankruptcy, Missouri protects $40,000 of a home and $5,000 of a vehicle, and Montana $442,862 of a home with a recorded declaration. Three bankruptcy courts, two in California and one in Ohio, raised the fee a Chapter 13 lawyer can take without a detailed application. Filing costs went up in Pennsylvania's and South Carolina's small claims courts and for injury cases in Tennessee. Washington's home sale tax brackets, New Mexico's cap on lawyer fees in workers' compensation and the first DUI license loss in Washington, D.C. changed too. Where the old figure still covers a case filed earlier, the page says so. California's home exemption also rises; we found no official list of the 2027 amounts yet, so the page gives our own calculation from the formula in the law and says that it is one.",
    commits: [],
    files: [{ path: "src/data/state-facts.json", marker: "up to $15,000 in cases filed from January 1, 2027 ($10,000 before that day)" }],
  },
  {
    id: "tick-shows-estimate",
    date: "2027-01-01",
    title: "Fix: ticking the terms box now brings up your estimate",
    body:
      "If you pressed the button before you had agreed to the Terms of Service, the page asked you to tick the box. After the tick nothing happened until you pressed the button again. Now the tick is enough: the page goes on to your figures, or tells you which field is still empty. You still agree by your own tick, and nothing is ticked for you. This holds for the cost calculator, the comparison of two states and the settlement calculator.",
    commits: [],
    files: [{ path: "src/components/compliance/TermsGate.tsx", marker: "button.click()" }],
  },
  {
    id: "chapter-7-fee-waiver",
    date: "2026-12-26",
    title: "The bankruptcy pages show the income line for a waiver of the Chapter 7 court fee",
    body:
      "Each state's bankruptcy page said that the court fee can be paid in installments, but not that a court can waive it in Chapter 7. It now gives the income line by family size, for one month's income, from the federal courts' 2026 table, says whose income counts on the official form, and says what the waiver does not cover. Alaska and Hawaii have their own lines.",
    commits: [],
    files: [{ path: "src/components/seo/bankruptcy-timing.tsx", marker: "When a court can waive the Chapter 7 fee" }],
  },
  {
    id: "settlement-medical-bills",
    date: "2026-12-26",
    title: "The settlement estimator can subtract medical bills or liens, and says when it does not",
    body:
      "The estimator subtracted the attorney's fee and the case costs only, and called what was left the client's net without saying that medical bills or liens repaid out of the settlement were not in it. There is now a field for them. When it is left at 0, the result is labeled as the amount before medical bills and liens. When the fee, the costs and the bills come to more than the settlement, the result says by how much. The field asks only for an amount, and what is typed there stays in the browser.",
    commits: ["c09f90d"],
    files: [],
  },
  {
    id: "dui-neither-plea-nor-trial",
    date: "2026-12-26",
    title: "The DUI pages say what their figure is not",
    body:
      "A DUI estimate here is one modeled figure for one of three kinds of case. It is neither the price of a plea nor the price of a trial, and the pages did not say so. They now do, and link to how each is commonly billed. They also say that we have no figure for court fines, higher insurance premiums, towing and impound, or for what a lawyer asks for up front.",
    commits: ["c09f90d"],
    files: [],
  },
  {
    id: "fee-lists-name-their-case",
    date: "2026-12-26",
    title: "The fee list on each matter page names the case its amounts belong to",
    body:
      "The list of common fees showed the amounts of one of the three cases without naming it. It now names that case. Where another case uses a different amount for the same item, that amount is given under the line. The state overview pages now say which case each moderate figure is for, and the state table on the personal injury page no longer has an attorney rate column, which read Contingency in every row. The figures are unchanged.",
    commits: ["c09f90d"],
    files: [],
  },
  {
    id: "privacy-measurements-without-cookies",
    date: "2026-12-25",
    title: "The privacy policy says what Google still receives after you decline",
    body:
      "Google Analytics receives measurements without cookies, and your IP address with them, before you make a choice in Europe and after you decline anywhere. The policy said so only for visitors in the EEA, the UK and Switzerland. It now says it for everyone, lists the addresses the measurements go to, and gives consent as the legal basis for cookies and the data collected with them only. It also now says that the category you choose in the cost calculator goes to Google Analytics.",
    commits: [],
    files: [{ path: "src/app/privacy/page.tsx", marker: "While analytics storage is off" }],
  },
  {
    id: "settlement-result-follows-the-fields",
    date: "2026-12-24",
    title: "The settlement estimator no longer keeps an old result beside changed amounts",
    body:
      "After a result was shown, changing the gross settlement or the fee percentage changed those two rows of the result but not the fee, the case costs or the net, so the rows no longer added up. The result is now removed when a field changes and is worked out again when the button is pressed. A case cost entry that could not be read as a number was counted as $0; it now shows an error. Amounts typed with a comma, such as 10,000, are read.",
    commits: ["29b3673"],
    files: [],
  },
  {
    id: "divorce-timing-rules",
    date: "2026-12-24",
    title: "California and South Carolina divorce pages now state the wait their law sets",
    body:
      "The California divorce page and calculator showed national month ranges starting at one month. California law sets a minimum of six months and one day, so that minimum is shown instead, with the change that lets a judge shorten it from January 1, 2027. The South Carolina page now says a no-fault divorce requires one year of living apart, which the national month ranges leave out. The other divorce pages say the ranges leave out any wait their state sets. The filing fee for a California joint petition was added, and the Tennessee entry now lists the 2027 fees first.",
    commits: ["f4e3f64"],
    files: [],
    links: [
      {
        label: "Judicial Council of California, summary of 2026 court-related legislation",
        url: "https://courts.ca.gov/system/files/file/2026-summary-court-related-legislation.pdf",
      },
      { label: "S.C. Code Title 20, Chapter 3", url: "https://www.scstatehouse.gov/code/t20c003.php" },
    ],
  },
  {
    id: "all-states-counted",
    date: "2026-12-24",
    title: "Averages, midpoints and ranks now count all 50 states and DC for every matter type",
    body:
      "A state whose moderate-complexity figures were identical to another state's used to be left out of the averages, midpoints and ranks. All 50 states and the District of Columbia are now counted for each matter type. The average changed for personal injury, bankruptcy, real estate closings, estate planning and immigration, and the midpoint changed for the first four of those. The state and matter overview pages now list every row. Personal injury figures are case expenses, not attorney fees, so sentences that rank matter types by amount now leave personal injury out. Tables and charts still list it, marked as case expenses. The cost estimates did not change.",
    commits: ["37abc2c"],
    files: [],
  },
  {
    id: "results-labeled-by-what-they-cover",
    date: "2026-12-24",
    title: "Personal injury and real estate closing results are no longer labeled as total costs",
    body:
      "The calculator called every result an estimated total cost, and the comparison tool showed a $0 hourly rate for personal injury. Personal injury results are now labeled as case expenses, with the attorney's contingency percentage beside them, and real estate closing results are labeled as attorney fees. The comparison tool no longer computes a difference between two matter types whose figures cover different things. On some pages a table and a sentence rounded the same difference from the midpoint to percentages one point apart; both now use the same rounding. The cost estimates did not change.",
    commits: ["b8b6749"],
    files: [],
  },
  {
    id: "divorce-filing-fees-and-residency",
    date: "2026-12-24",
    title: "Divorce court filing fees and residency requirements added, each quoted from an official page",
    body:
      "The divorce cost by state table now has a court filing fee column and a residency requirement column, and a state's overview page shows the same two entries when at least one of them was found. Each state's divorce cost page shows the filing fee summary, its source links and the date it was read, where one was found. In the table and on the overview pages each entry gives a short summary and the text it comes from, quoted from a state court, government or legislature page, with a link to that page and the date it was read. Where the source says the fee depends on the county or location, the entry is marked Set locally. Where no official text stating the whole rule was found, the entry is marked Not verified and shows no figure. Where that entry is the filing fee, the state's divorce cost page says the fee depends on the state, court and case type.",
    commits: ["cf869c6"],
    files: [{ path: "src/data/divorce-court-facts.json", marker: '"checkedOn": "2026-12-23"' }],
  },
  {
    id: "hub-tables-charts-and-sources",
    date: "2026-12-24",
    title: "State and matter overview pages now show the figures, a chart and the sources",
    body:
      "Each state overview page now lists the simple, moderate and complex estimates, the attorney rate, the midpoint of the state medians and the rank for each matter type it covers. Each matter overview page lists the simple, moderate and complex estimates and the attorney rate for each state it covers, with a low-to-high range for the moderate one. Both answer the page's question in the opening paragraph and link to the published guides and surveys the estimates are modeled from. The home page, the state and matter overview pages, each state's matter pages, the comparison page, the divorce cost by state page and the statistics page now have a chart drawn from the same cost estimates. The cost figures did not change.",
    commits: ["cf869c6"],
    files: [],
  },
  {
    id: "same-estimate-states-corrected",
    date: "2026-12-24",
    title: "States with the same estimate are no longer listed as being below",
    body:
      "On some state matter pages, the sentence listing the nearest states below included states whose estimate is the same as the page's own, so the fall in cost it gave for passing them could be too small. A state with the same estimate is now described as having the same figure, and only states with a lower or higher estimate are listed as below or above.",
    commits: ["1565744"],
    files: [],
  },
  {
    id: "generated-statements-corrected",
    date: "2026-11-22",
    title: "Generated sentences that contradicted a page's own figures were corrected or deleted",
    body:
      "Several sentences on the state and matter pages, the hubs, the home page, the About page, the footer and the fees guide were produced by templates. Where a sentence made a ranking, comparison, count or cause claim that the figures printed on the same page did not support, it now states only what the table shows, or it was deleted.",
    commits: ["1c7218e", "4d8fe23", "6357758", "886034c", "0ddd2af"],
    files: [],
  },
  {
    id: "unsupported-claims-removed",
    date: "2026-11-22",
    title: "Claims the data could not back were removed, and the figures are described as modeled estimates",
    body:
      "Wording that described the figures as recorded, verified or kept on a fixed refresh schedule was removed. Durations are described as a national assumption, and the common fee lines are labeled as nationwide ranges rather than state figures.",
    commits: ["0bbc73e", "0389b77", "e638b87", "a0cd4c7"],
    files: [],
  },
  {
    id: "california-divorce-filing-fee",
    date: "2026-11-22",
    title: "California divorce court filing fee now shown with its source; other states no longer print a national range",
    body:
      "The California divorce court filing fee is shown as $435-$450, with the source (the California Courts self-help guide) and the date it was checked. The other states' court filing fee line no longer prints a dollar range and says the court sets the fee and it varies by county. Percentages derived from the old range were removed.",
    commits: ["ddff296"],
    files: [{ path: "src/data/divorce-court-facts.json", marker: "selfhelp.courts.ca.gov" }],
    links: [
      { label: "California Courts Self-Help Guide, File divorce papers", url: "https://selfhelp.courts.ca.gov/divorce/start-divorce/file" },
    ],
  },
  {
    id: "consent-controls",
    date: "2026-11-22",
    title: "Consent controls changed",
    body:
      "The consent default for ads and analytics is now set in the page HTML by region before the ad script. Outside the EEA, the UK and Switzerland no consent banner opens automatically; in those regions the choice is handled by Google's consent dialog, and Decline withdraws consent. If Manage consent cannot open Google's dialog, a decline-only notice opens instead.",
    commits: ["d7cad0a", "ae95dd9", "5a767b6", "140a992", "66aaa4c"],
    files: [],
  },
  {
    id: "forms-and-policy-pages",
    date: "2026-11-22",
    title: "Forms, policy pages and links to unrelated sites brought in line with what the site does",
    body:
      "The contact and feedback forms no longer report success when nothing was delivered. The Privacy page was rewritten to match the analytics, ads, forms and cookies in use. A Terms section with placeholder text was removed, and a block of links to unrelated sites was removed.",
    commits: ["16324d6", "df71c0a", "8aad6d9", "89c635a"],
    files: [],
  },
  {
    id: "page-dates-follow-changes",
    date: "2026-11-22",
    title: "Page dates now follow the day a page's content changed",
    body:
      "The dates shown on pages, the dates in the sitemap and the dates in structured data now come from a record, kept for each group of pages, of when the content last changed, instead of one sitewide date.",
    commits: ["49a17d9", "bf4f96e", "6a61260"],
    files: [{ path: "src/data/content-dates.json", marker: '"basis": "content-changed"' }],
  },
];

export const NEWEST_UPDATE_DATE: string = SITE_UPDATES[0]!.date;
