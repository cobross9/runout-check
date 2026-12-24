/* one supply run: its own size, what that size carries, and a hand-off to the Runout screen */
const flexCap=d=>Math.round(0.744*Math.pow(d,2.632)/5)*5;// flex at 0.10" per 100 ft (metal-equivalent friction ÷ 1.76)
/* the duct sheet: step through every supply duct, see the air it gets, size it, say how it was found, add a wye and shape its branches */
const SIZES=[4,5,6,7,8,9,10,12,14,16];
