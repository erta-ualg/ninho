# Formula Student Germany - Technical Vehicle System Documentation 2026

**Source Document**: FSG26_TVSD_PT_Faro_Ualg_Car_803_TID_1538_20260612-125724 (1) (2).pdf

## General Information

- **Team**: PT Faro Ualg - EV Team | Engineering Racing Team Algarve
- **University**: University of Algarve
- **Car Number**: 803
- **Team Page**: tid.fsg.one/1538
- **Releaser**: Jan Sousa
- **Date**: 2026-06-12

## Targets

- **Goal 1 (Prio 1) Technical Foundation & Vehicle Completion**: Complete a reliable EV platform validated with static and dynamic testing. Establish CAD, FEA and simulation workflows reusable for the 2027 vehicle.
- **Goal 2 (Prio 2) Team Structure & Knowledge Transfer**: Document all subsystems with standardised technical reports and design logs. Build an interdisciplinary knowledge base covering major vehicle systems.
- **Goal 3 (Prio 3) Event Performance & Visibility**: Successfully complete scrutineering and all static events at FSPT 2026. Achieve a competitive Design Event score as a Class II first-year team.

**Subsystem-specific targets breakdown:**
The objective of developing a complete and validated EV platform was systematically divided into subsystem level goals, aligned with a shared mass and timeline budget. The chassis targets a sub-30 kg spaceframe with torsional stiffness exceeding 1000 Nm/deg (verified via FEA). The accumulator focuses on a safe LFP pack for Endurance events, with the BMS bench-tested before integration. The tractive system aims for dependable performance of two QS138 motors. Software priority is a robust VCU state machine where all essential safety checks (APPS, BPPC, SDC) are validated before movement. Subsystem leads maintain a milestone checklist reviewed monthly.

## Performance Forecast

| Dynamic Discipline | Last Season | 2026 Forecast | Improvement |
| :----------------- | :---------- | :------------ | :---------- |
| AutoX              | DNF         | 0 s           |             |
| DV AutoX           | DNF         | N/A           |             |
| Acceleration       | DNF         | 0 s           |             |
| DV Acceleration    | DNF         | N/A           |             |
| Skidpad            | DNF         | 0 s           |             |
| DV Skidpad         | DNF         | N/A           |             |
| Endurance          | DNF         | 0 s           |             |

## Mechanical / Structural Engineering

### Chassis & Primary Structure

- **Chassis Construction**: Welded tubular chassis w/ E355 unalloyed steel following EN10219-12
- **Bare frame weight**: 31 Kg (27.96 kg chassis + 5.04 kg supports+weld estimate)
- **Chassis Torsional Stiffness**: FEA in progress, target >1000 Nm/deg (SolidWorks Simulation)
- **Crush Zone Material**: Dow Impax 700 (IA standard)
- **Primary FEA/CAE Software Stack**: SolidWorks Simulation 2025

### Aerodynamics & Attachments

- **Aero Package Mass**: Total weight: 3kg, front fairing 1.5kg + bottom 1.5kg (estimated)
- **Front Wing Mounting Strategy**: N/A
- **Underbody/Diffuser Attachment**: 3D printed supports w/ threaded inserts

**Design Trade-off (Performance, Weight, Manufacturability):**
To achieve adequate torsional stiffness while ensuring manufacturability by a first-year team, three concepts were considered: a CFRP monocoque, an aluminum chassis, and a steel tubular spaceframe. CFRP had the best stiffness-to-weight ratio but was impractical due to lack of specialized equipment. Aluminum required TIG welding expertise the team lacked. The tubular E355 steel chassis was chosen because it could be fabricated with standard MIG welding equipment available at the university, easy to source, and allowed straightforward field repairs. The weight penalty was acceptable as it directly enhanced reliability for a Class II debut.

## Driver Interface

### Controls & Displays

- **Steering Wheel Controls**: 1 rotary encoder (Drive Mode: Straight/Corner)
- **Primary Driver Information System**: TBD - target 4-5 in TFT LCD display
- **Critical Info Displayed**: Speed, TSAL status, BMS fault, pack voltage, drive mode
- **Pedal Characteristics**: Electronic throttle (dual APPS 1-99%) hydraulic brake, linear profile

### Ergonomics & Safety Integration

- **Pedal Box Adjustability**: TBD - target 80 mm fore-aft rail adjustment
- **Seat Integration**: fiberglass & expanding foam 5-point harness
- **Driver Visibility**: TBD estimated >200° lateral visibility, no mirrors
- **Steering Wheel**: TBD-target 270 mm diameter, rubber grip, 0° angle

**Interface Design Balance:**
Focused on simplicity, clarity, and reliability. The display shows only five key parameters to minimize distractions. Drive mode is controlled by a single rotary encoder requiring deliberate rotational input to prevent accidental changes. Fault alerts use full-screen color changes (red for critical, yellow for warning). The pedal box employs a dual APPS electronic throttle with hardware plausibility checks. Driver safety uses a 6-point seat/harness compliant with FSG T.2, allowing extraction under 5 seconds.

## Tractive System

### Accumulator & Cooling

- **Accumulator Cell**: Samsung INR21700-53G2, NMC, 24S12P, 3.6V/cell
- **Voltage (Nominal / Max)**: 86.4 / 100.8 V
- **Usable Energy Capacity**: 4.20 kWh
- **Peak Discharge / Regen Power**: 20 / 10 kW
- **Cooling System Layout**: Parallel forced air for 2 motors, inverter, and batteries
- **Nominal Coolant Flow Rate**: N/A - forced air cooling

### Motor, Gearbox & Inverter

- **Motor Configuration**: N/A front; 2 RWD, Kunray, inboard
- **Motor Type & Peak Power**: N/A front; 2x rear, TBD kW peak (Kunray, 72V)
- **Gearbox**: Single-stage chain drive, TBD-November 2026
- **Inverter**: FarDriver NS18, MOSFET FOC, 48-72 V, 300 A
- **Switching Frequency**: TBD - FarDriver NS18 factory configured, FOC modulation

**Tractive System Design Balance:**
Functional safety is prioritized above all, followed by thermal management, then peak performance. Samsung NMC cells were chosen for well-documented performance. The Orion 2 BMS provides continuous oversight and hardware-based protections that trigger SDC opening under fault conditions. The accumulator physically segregates the tractive system from driver/bodywork. Forced-air cooling was selected over liquid to mitigate pump failure risks, simplify packaging, and reduce weight.

## LV-Electrics / Electronics

### Power & Distribution

- **LV Battery**: 2S1P AGM Lead-Acid, 24 V nominal, 12 Ah
- **Power Distribution**: Centralised fuse board, per-subsystem automotive fuses, Mersen Amp-Trap (HV), EV200 contactor
- **Wiring Harness Mass**: TBC 5kg - 7kg
- **Primary Connectors**: Automotive sealed, TE EV200 (HV), CAN bus
- **Peak Load**: TBC estimated 180 W peak

### Safety & Control

- **Key Control Units**: Orion 2 BMS, FarDriver NS18 inverter, VCU
- **Key Communication Protocols**: CAN 2.0B, 1 Mbit/s
- **Critical Sensor #1**: Orion 2 BMS current sensor

**Electrical Architecture & Reliability:**
A modular approach uses the Orion 2 BMS as the central communication hub via CAN bus. Reliability is ensured through automotive-grade components, individual fuses for LV subsystems, Mersen Amp-Trap fuse, and TE EV200 contactors. The design emphasizes simplicity and fault isolation.

## Vehicle Performance

- **Performance Prioritisation**: Reliability and event completion over peak performance
- **Torque Control Strategy**: Driver APPS -> FarDriver NS18 current command -> rear axle torque output
- **Suspension Type (F/R)**: double wishbone suspension w/push rod
- **Steering System**: Rack and pinion, RWD, ratio TBD
- **Steering Lock-to-Lock**: 200°
- **Damper Type**: coilovers
- **Brake System**: Dual circuit hydraulic + balance bar for front/rear
- **Brake Discs**: steel 254mm diam. 6.35mm on both
- **Tire**: MRF Motorsport Tyres ZTD1 Racing Slick 200/540 R13

**Simulation & Test Correlation:**
Simulation-first strategy using a point-mass lap model. Once physical testing starts in 2026, CAN data will be systematically compared against predictions to refine the model, starting with the tyre friction model.
Aerodynamics focused on minimizing drag via CFD. Without on-track pressure measurements, validation will correlate simulated predictions with real-world straight-line acceleration data (target within 10%).

## Software

- **VCU Update Rate**: Target: 200 Hz, TBD
- **Data Logging**: All CAN logged in chunks to 64GB High Endurance SD in raw binary
- **Telemetry Method**: Full CAN via 4G Pi to cloud relay/emergency black box (~100ms latency)
- **CI/CD Pipeline**: GitHub Actions (Go-based telemetry server and unit tests)
- **Primary Safety Mechanisms**: VCU hardware watchdog, strict APPS/BPPC plausibility logic, physical SDC interlocks

**Software Functional Safety & Robustness:**
Central, deterministic state machine (Boot, Precharge, Ready, Driving, Fault, Shutdown). Separation of vehicle control from safety validation. If the VCU hangs, an independent hardware watchdog automatically opens the Shutdown Circuit (SDC). Validation uses a telemetry stack paired with Hardware-in-the-Loop (HIL) simulations to test all state transitions before track deployment.

## Autonomous Functionality

- **Not Applicable**: Class II entry.
