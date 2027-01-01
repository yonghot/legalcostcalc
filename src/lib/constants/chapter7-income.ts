/** Median family income for one earner and for families of two, three and four, as the U.S. Trustee Program prints it for cases filed on or after INCOME_LINES_FROM. */
export const INCOME_LINES_FROM = "2026-12-01";
export const INCOME_LINES_READ_ON = "2027-01-01";
export const INCOME_LINES_SOURCE = {
  citation: "U.S. Trustee Program, median family income by family size",
  url: "https://www.justice.gov/ust/eo/bapcpa/20261201/bci_data/median_income_table.htm",
};

export const INCOME_FORM_SOURCE = {
  citation: "Official Form 122A-1",
  url: "https://www.uscourts.gov/sites/default/files/form_b122a-1.pdf",
};
export const CHAPTER_7_BASICS_SOURCE = {
  citation: "United States Courts, Chapter 7 basics",
  url: "https://www.uscourts.gov/court-programs/bankruptcy/bankruptcy-basics/chapter-7-bankruptcy-basics",
};

/** Added to the line for four, for each person more. */
export const INCOME_LINE_STEP = 11_100;

const LINES: Readonly<Record<string, readonly [number, number, number, number]>> = {
  AL: [64_039, 78_144, 93_610, 109_489],
  AK: [80_856, 112_922, 117_696, 126_552],
  AZ: [75_555, 90_617, 101_269, 122_032],
  AR: [59_253, 75_219, 78_649, 96_840],
  CA: [81_663, 102_298, 120_213, 140_885],
  CO: [85_946, 109_235, 131_286, 156_866],
  CT: [89_029, 109_649, 136_767, 166_986],
  DE: [80_816, 101_327, 118_738, 127_600],
  DC: [93_268, 168_520, 168_520, 216_163],
  FL: [72_098, 87_396, 100_486, 119_299],
  GA: [69_333, 87_362, 102_553, 118_820],
  HI: [89_642, 101_194, 125_986, 150_350],
  ID: [76_002, 85_458, 106_026, 118_396],
  IL: [74_884, 93_061, 114_686, 140_668],
  IN: [65_658, 80_857, 100_438, 117_908],
  IA: [68_803, 88_165, 103_981, 122_967],
  KS: [69_680, 85_469, 103_890, 120_456],
  KY: [62_930, 74_028, 89_873, 110_042],
  LA: [56_932, 74_701, 82_348, 111_537],
  ME: [74_527, 94_366, 114_085, 137_199],
  MD: [89_482, 117_801, 144_127, 171_364],
  MA: [89_179, 111_191, 141_709, 185_278],
  MI: [69_577, 84_104, 102_892, 125_906],
  MN: [77_140, 100_901, 130_664, 152_087],
  MS: [52_930, 66_213, 79_203, 100_104],
  MO: [65_951, 83_660, 100_252, 122_869],
  MT: [77_496, 90_924, 112_046, 123_999],
  NE: [66_600, 90_849, 107_655, 130_425],
  NV: [71_086, 90_971, 101_284, 116_683],
  NH: [91_476, 111_433, 150_589, 175_662],
  NJ: [91_044, 109_957, 135_835, 170_493],
  NM: [66_533, 81_969, 89_104, 96_588],
  NY: [73_354, 93_084, 115_229, 143_194],
  NC: [70_126, 86_974, 99_925, 121_355],
  ND: [75_968, 96_819, 110_277, 134_842],
  OH: [67_830, 83_560, 101_158, 125_047],
  OK: [62_536, 78_377, 89_289, 103_348],
  OR: [77_737, 95_333, 113_666, 138_109],
  PA: [72_792, 88_912, 113_089, 136_650],
  RI: [79_829, 98_054, 121_712, 146_474],
  SC: [65_934, 82_117, 92_672, 114_866],
  SD: [67_086, 92_160, 109_701, 110_043],
  TN: [68_794, 83_038, 98_638, 114_976],
  TX: [69_874, 87_570, 102_464, 120_989],
  UT: [85_650, 95_373, 117_428, 126_150],
  VT: [74_424, 96_256, 134_928, 134_928],
  VA: [83_324, 104_044, 133_175, 157_097],
  WA: [89_713, 108_595, 131_135, 152_962],
  WV: [63_329, 67_171, 84_717, 100_394],
  WI: [72_447, 89_694, 111_437, 132_488],
  WY: [83_518, 91_517, 98_652, 116_033],
};

export const incomeLine = (stateCode: string, people: number): number => {
  const line = LINES[stateCode]!;
  return people <= line.length ? line[people - 1]! : line[line.length - 1]! + (people - line.length) * INCOME_LINE_STEP;
};
