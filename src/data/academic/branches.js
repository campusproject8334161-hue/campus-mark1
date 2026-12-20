// Central branch mapping. Display names are configurable. `pinCodes` = codes used inside student PINs (two letters, except SCT which is three).
// Branch names confirmed by the project owner (2026-12-19). verified:false => the PIN branch code is still provisional.
export const COLLEGE_CODE = '005';
export const BRANCHES = {
  CSE:{name:'Computer Science Engineering',pinCodes:['CS'],regulations:['C-24','C-26'],verified:true},
  ECE:{name:'Electronics and Communication Engineering',pinCodes:['EC'],regulations:['C-24','C-26'],verified:false},
  EEE:{name:'Electrical and Electronics Engineering',pinCodes:['EE'],regulations:['C-24','C-26'],verified:false},
  ME:{name:'Mechanical Engineering',pinCodes:['ME'],regulations:['C-24','C-26'],verified:false},
  CE:{name:'Civil Engineering',pinCodes:['CE'],regulations:['C-24','C-26'],verified:false},
  SCT:{name:'Semiconductor Technology',pinCodes:['SCT'],regulations:['C-26'],verified:true},
  ES:{name:'Embedded Systems Engineering',pinCodes:['ES'],regulations:['C-24','C-26'],verified:false},
};
