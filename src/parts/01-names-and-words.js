/* ---------- pointing things out: every small part you can tap, in plain words for the homeowner ----------
   a = the assembly it belongs to (tapping any piece pulls up the whole assembly), n = name, s = short name for tags on the drawing,
   w = what it is and why it matters, k = what it can be marked as (m = missing, a = needs attention), ref = code section when it's required */
const COMP={
 gasline:{a:'gas',n:'Gas line',s:'gas line',w:'Black iron pipe that brings natural gas to the furnace.',k:'a'},
 shutoff:{a:'gas',n:'Gas shut-off valve',s:'gas shut-off',w:'Turns the gas off right at the furnace, for service or in an emergency. Code wants one in the same space as the furnace, within 6 feet of it.',k:'ma',ref:'IRC G2420.5'},
 trap:{a:'gas',n:'Sediment trap',s:'sediment trap',w:'A tee with a capped pipe hanging down, called a drip leg. The gas turns the corner, and dirt, rust and moisture in the line drop into the leg instead of reaching the furnace\'s gas valve, where they can make it stick or leak. Code requires one at the furnace.',k:'ma',ref:'IRC G2419.4'},
 flex:{a:'gas',n:'Gas connector',s:'gas connector',w:'The flexible connector into the furnace. It stays outside the cabinet; a steel nipple goes through the grommet.',k:'a'},
 flue:{a:'vent',n:'Flue pipe',s:'flue',w:'Double-wall vent that carries the burner exhaust, carbon monoxide included, up through the roof. The joints have to be tight, and it needs an inch of clearance to wood.',k:'a'},
 exhaust:{a:'vent',n:'PVC exhaust',s:'exhaust',w:'Carries the furnace\'s cooled exhaust outside.',k:'a'},
 intake:{a:'vent',n:'Combustion air intake',s:'intake',w:'Brings outside air to the burners, so the furnace never burns the air in the attic or the house.',k:'a'},
 primary:{a:'drain',n:'Primary drain line',s:'drain line',w:'Carries the water the coil pulls out of the air (in Houston, gallons a day) to a drain.',k:'a'},
 ptrap:{a:'drain',n:'P-trap',s:'P-trap',w:'One molded PVC piece, socket on each end. The water standing in its U-bend seals the drain against the blower\'s air pressure, so water flows out instead of sitting in, or blowing out of, the coil\'s pan. The open tee above it is where the line gets flushed.',k:'ma'},
 float1:{a:'drain',n:'Primary safety switch',s:'primary safety switch',w:'A float switch in the drain line. If the line clogs and water backs up, it shuts the cooling off before anything overflows.',k:'ma'},
 float2:{a:'drain',n:'Secondary safety switch',s:'secondary safety switch',w:'A float switch on the coil\'s backup drain port. If the coil\'s pan starts to fill, it shuts the system off before water reaches the ceiling.',k:'ma'},
 ftrap:{a:'drain',n:'Furnace condensate trap',s:'furnace trap',w:'A 90% furnace makes water while it heats. Its own trap and drain tie into the primary line.',k:'a'},
 auxpan:{a:'pan',n:'Auxiliary drain pan',s:'aux pan',w:'A metal pan under the equipment. If the coil\'s drain or pan fails, it catches the water so it doesn\'t come through the ceiling.',k:'ma'},
 panswitch:{a:'pan',n:'Pan float switch',s:'pan switch',w:'Clipped on the pan. If water collects in the pan, it shuts the system off.',k:'ma'},
 secline:{a:'pan',n:'Secondary drain',s:'secondary drain',w:'The coil\'s backup outlet, turned down into the pan.',k:'a'},
 edrain:{a:'pan',n:'Emergency drain',s:'emergency drain',w:'Its own line from the pan to a spot where dripping water gets noticed, usually over a window. Water there means the main drain is stopped up.',k:'ma'},
 lineset:{a:'lineset',n:'Refrigerant lines',s:'line set',w:'Copper lines to the outdoor unit. The big (suction) line has to be insulated so it doesn\'t sweat into the attic or lose cooling. With the coil above the outdoor unit or level with it, the suction line rises above the top of the coil before it heads down, then runs level or pitched toward the outdoor unit with no dips, so oil makes it back to the compressor and liquid can\'t drain into it between cycles. It\'s strapped every 8 feet or so and kept off the framing and the ducts.',k:'a',ref:'IRC M1411.6 (Houston: R-3 or better); manufacturer\'s piping instructions'},
 disconnect:{a:'elec',n:'Service disconnect',s:'disconnect',w:'A switch that cuts power at the unit so it can be worked on safely. It has to be within sight of the equipment.',k:'ma'},
 tstat:{a:'elec',n:'Thermostat wire',s:'thermostat wire',w:'Low-voltage wire from the thermostat that tells the system when to run.',k:'a'},
 dvalve:{a:'drain',n:'Drain shut-off valve',s:'drain valve',w:'A ball valve where the drain leaves the coil. It gets closed only while the line is flushed or vacuumed, so the water and sludge don\'t go back into the coil\'s pan. It has to stay open: closed, the coil\'s pan backs up.',k:'a'},
 drainins:{a:'drain',n:'Drain line insulation',s:'drain insulation',w:'Black foam insulation (Armaflex) on the drain line. The water in the line is cold, so a bare pipe sweats in Houston\'s humid air, and the drips stain the ceiling or the floor below. Houston\'s code wants the first 15 feet of the primary drain inside the house insulated.',k:'ma',ref:'Houston amendment to IRC M1411.3'},
 meter:{a:'meter',get n(){return METER[mType()].n},get s(){return METER[mType()].s},get w(){return METER[mType()].w},k:'a'},
 bulb:{a:'meter',n:'TXV sensing bulb',s:'sensing bulb',w:'Strapped tight to the suction line and wrapped in insulation, because inside the coil the air blowing past it would throw off its reading. It reads how warm the gas leaving the coil is and tells the TXV how far to open. Loose, or with the wrap off, the valve hunts or overfeeds.',k:'a'},
 sensor:{a:'meter',n:'Suction line sensor',s:'sensor',w:'Clipped to the suction line. It tells the control board how warm the gas leaving the coil is, so the board knows how far to open the EEV.',k:'a'},
 mastic:{a:'seal',n:'Duct mastic',s:'mastic',w:'Thick gray-black paste, called pookie in the field, brushed over every joint the air passes through: where the return and the supply plenum meet the equipment, the transition, and round every collar and ceiling box. It stays sealed where tape lets go in attic heat. A dry joint leaks cooled air into the attic and pulls hot, dusty attic air in.',k:'ma',ref:'IRC M1601.4.1'},
 dist:{a:'meter',n:'Distributor',s:'distributor',w:'Splits the refrigerant evenly into the coil\'s circuits through the small copper tubes. A kinked or plugged tube starves part of the coil.',k:'a'}};
/* the three kinds of metering device at the coil */
const METER={piston:{n:'Piston (fixed orifice)',s:'piston',w:'A small brass piston with one precisely sized hole, inside the brass nut where the liquid line meets the coil. Forcing the refrigerant through that hole drops its pressure, so it boils in the coil and gets cold. It can\'t adjust, so the refrigerant charge has to be just right.'},
 txv:{n:'Expansion valve (TXV)',s:'TXV',w:'Feeds refrigerant into the coil and adjusts itself. The bulb strapped to the suction line tells it how warm the gas leaving the coil is, and it opens or closes to keep the coil working full without sending liquid back to the compressor.'},
 eev:{n:'Electronic expansion valve (EEV)',s:'EEV',w:'The electronic version of an expansion valve. A small motor, run by the system\'s control board, opens it a step at a time to feed the coil exactly what it needs, going by the sensor on the suction line.'}};
const mType=()=>METER[S.bMeter]?S.bMeter:'txv';
const ASM={gas:{n:'Gas line',w:'The gas supply to the furnace: the shut-off valve, the sediment trap and the connector into the cabinet.'},
 vent:{n:'Furnace vent',w:'Carries the burner exhaust out of the house.'},
 drain:{n:'Condensate drain',w:'The coil pulls water out of the air. This is how it leaves the house, with the switches that shut the system off if it can\'t.'},
 pan:{n:'Auxiliary drain pan',w:'The backup under the equipment in case the main drain fails.'},
 lineset:{n:'Refrigerant lines',w:'The copper lines between the coil and the outdoor unit.'},
 elec:{n:'Power and controls',w:'The service disconnect and the thermostat wire.'},
 seal:{n:'Duct sealing',w:'Mastic over the joints, so the blower moves the house\'s air and not the attic\'s.'},
 meter:{n:'Metering device',w:'Where the liquid refrigerant from the outdoor unit enters the coil. It drops the pressure so the refrigerant boils in the coil and pulls the heat out of the air.'}};
const PART={ret:{n:'Return',w:'Where the house air comes back to the system. If it\'s too small, the system is starved for air and can\'t heat or cool right.'},
 filter:{n:'Filter',w:'Cleans the air before it reaches the blower and the coil. A dirty filter chokes the airflow and makes everything work harder.'},
 unit:{n:'Furnace',w:'Heats the air, and its blower moves all the air in the house, heating or cooling.'},
 ah:{n:'Air handler',w:'Holds the blower, the cooling coil and the electric heat.'},
 trans:{n:'Transition',w:'The sheet-metal adapter between the furnace and the coil.'},
 coil:{n:'Evaporator',w:'Where the air gets cooled and the humidity comes out as water.'},
 plenum:{n:'Supply plenum',w:'The box the conditioned air fills before the ducts carry it to each room.'},
 run:{n:'Supply duct',w:'Flex duct that carries air to one room\'s vent.'},
 attic:{n:'Attic',w:'Where the ducts live: how much room there is, the insulation on the floor, how the attic breathes, and what\'s under the roof deck.'}};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const noteOf=id=>(S.bNote||{})[id]||'';
