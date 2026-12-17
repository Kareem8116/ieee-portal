// ═══════════════════════════════════════════════════════════
//  IEEE KSB — Student Portal & Grade Management
//  Apps Script Backend
//  
//  SHEET STRUCTURE:
//    Sheet "Students"   : ID | Name | Email
//    Sheet "Grades"     : Student ID | Assessment | Grade | Max Grade | Date | Notes
//    Sheet "Submissions": Name | Student ID | Email | Quiz Title | Score | Max Grade | Total Questions | Correct Answers | Time Taken (s) | Tab Switches | Submitted At | Answers JSON
// ═══════════════════════════════════════════════════════════

const SPREADSHEET_ID = '1_V9NN1yTY_AmoZLx6N3NtI3FUFYDbbpclgeir9ZpoHw';
// Admin key is NO LONGER stored in this file (it used to be hardcoded here,
// which meant anyone reading the public repo could see it).
// It now lives in Script Properties (server-side only):
//   1. In the Apps Script editor: Project Settings > Script properties > Add
//   2. Property: ADMIN_KEY   Value: <your admin password>
//   (or run the setupAdminKey() function below once, then delete it)
// Admin calls fail with a clear error until the property is set.
function getAdminKey() {
  return PropertiesService.getScriptProperties().getProperty('ADMIN_KEY') || '';
}

// One-time setup: run this once from the editor to store the admin password
// in Script Properties, then delete this function. Change the value below
// to a NEW password if you want to rotate it (the old one stops working).
function setupAdminKey() {
  PropertiesService.getScriptProperties().setProperty('ADMIN_KEY', 'CHANGE-ME-NEW-PASSWORD');
}

// ───────────────────────────────────────────────────────────
//  EXAMS + QUESTION BANK  (SERVER-SIDE ONLY)
//  These used to live in index.html, where any student could read
//  the questions AND the correct answers from View Source.
//  They now live here, in the Apps Script server code. The browser
//  only ever receives public questions (no answers) and, after a
//  submit, a review — and only when the admin enabled showAnswers.
//  NOTE: this repo is public, so the bank is still readable here on
//  GitHub. To hide it completely, make the repo private or move the
//  bank into a private Google Sheet.
// ───────────────────────────────────────────────────────────
const EXAMS = [{"id": "last-quiz-vlans-rstp", "label": "LAST QUIZ (VLANs , RSTP )", "duration": 30, "maxGrade": 30, "open": true, "showAnswers": true}, {"id": "vlans-rstp-quiz-1", "label": "VLANs & RSTP Quiz", "duration": 30, "maxGrade": 30, "open": false, "showAnswers": true}, {"id": "switching-quiz-1", "label": "Switching Quiz 1", "duration": 30, "maxGrade": 30, "open": false, "showAnswers": true}];

const QUESTION_BANK = {"switching-quiz-1": [{"id": 1, "type": "mcq", "text": "Which device is used to connect different networks together?", "options": ["Switch", "Router", "Access Point", "Hub"], "correct": 1, "wrongReasons": {"0": "A Switch operates at Layer 2 and forwards frames within the same network (LAN), not between different networks.", "2": "An Access Point extends a wired LAN to wireless clients within the same network; it does not route between different networks.", "3": "A Hub is a Layer 1 repeater that simply floods signals within a single collision domain/network."}, "explanation": "Router — A Router operates at Layer 3 (Network layer) and uses IP addresses to route packets between different networks."}, {"id": 2, "type": "mcq", "text": "The Network Access Layer in the TCP/IP model corresponds to which OSI layers?", "options": ["Network + Data Link", "Application + Presentation + Session", "Data Link + Physical", "Transport + Network"], "correct": 2, "wrongReasons": {"0": "In TCP/IP, the Network layer of OSI maps to the Internet layer, not the Network Access layer.", "1": "Application + Presentation + Session map to the TCP/IP Application layer.", "3": "Transport maps to TCP/IP Transport, and Network maps to TCP/IP Internet."}, "explanation": "Data Link + Physical — The TCP/IP Network Access (Link) layer combines OSI Layer 2 (Data Link) and Layer 1 (Physical)."}, {"id": 3, "type": "mcq", "text": "By default, a dynamic CAM table entry expires after how long of inactivity?", "options": ["30 seconds", "60 seconds", "1 hour", "300 seconds"], "correct": 3, "wrongReasons": {"0": "30 seconds is much shorter than the default Cisco CAM aging timer (30 seconds is closer to STP listening+learning delay).", "1": "60 seconds is not the default aging time on Cisco switches.", "2": "1 hour (3600 seconds) is far longer than the standard dynamic MAC aging timer."}, "explanation": "300 seconds (5 minutes) — Cisco switches age out inactive dynamic MAC entries after 300 seconds by default."}, {"id": 4, "type": "mcq", "text": "You have a Full Mesh network with 8 devices. What is the minimum number of cables needed so that every device is directly connected to every other device?", "options": ["28", "56", "64", "8"], "correct": 0, "wrongReasons": {"1": "56 is D × (D − 1) without dividing by 2 (that counts each bidirectional link twice).", "2": "64 is D², which does not represent unique point-to-point cables in a full mesh.", "3": "8 cables would only form a ring or star, not a full mesh where every device connects to every other device."}, "explanation": "28 — Using the full mesh formula N × (N − 1) / 2 = 8 × 7 / 2 = 28 cables."}, {"id": 5, "type": "mcq", "text": "When you ping another device, the messages use the ICMP protocol. At which OSI layer does ICMP operate, and what is its PDU called?", "options": ["Transport Layer – Segment", "Data Link Layer – Frame", "Application Layer – Data", "Network Layer – Packet"], "correct": 3, "wrongReasons": {"0": "ICMP does not use TCP or UDP and does not operate at the Transport layer.", "1": "The Data Link layer handles Frames (MAC addresses), whereas ICMP is an IP-level Layer 3 control protocol.", "2": "Although ping is triggered by an application/CLI tool, ICMP itself is a Layer 3 Network protocol, not Layer 7."}, "explanation": "Network Layer – Packet — ICMP operates at Layer 3 (Network layer) alongside IP, so its PDU is a Packet."}, {"id": 6, "type": "mcq", "text": "Which rack houses the Core Switch, routers, and servers in the Data Center / Server Room?", "options": ["IDF", "MDF", "Patch panel", "Access closet"], "correct": 1, "wrongReasons": {"0": "IDF (Intermediate Distribution Frame) is a floor/building wiring closet that houses Access switches, not the main Data Center.", "2": "A Patch panel is passive cabling hardware used inside a rack, not the main distribution rack itself.", "3": "An Access closet (like an IDF) holds user-facing access switches, not Core switches and servers."}, "explanation": "MDF — The Main Distribution Frame (MDF) is the central room/rack housing Core switches, routers, and servers."}, {"id": 7, "type": "mcq", "text": "The first 24 bits of a MAC address (the OUI) identify the:", "options": ["Unique NIC serial number", "VLAN", "Vendor / manufacturer", "Switch port"], "correct": 2, "wrongReasons": {"0": "The last 24 bits identify the unique NIC serial number assigned by the vendor, not the first 24 bits.", "1": "VLAN IDs are carried in 802.1Q tags, not inside the MAC address.", "3": "Switch ports are local physical interfaces, not encoded in the burned-in MAC address."}, "explanation": "Vendor / manufacturer — The first 24 bits (OUI) are assigned by IEEE to identify the hardware manufacturer."}, {"id": 8, "type": "mcq", "text": "Which duplex mode requires CSMA/CD to detect collisions and coordinate turns?", "options": ["Full duplex", "Half duplex", "Both", "Neither"], "correct": 1, "wrongReasons": {"0": "Full duplex allows simultaneous send and receive on separate wire pairs, so collisions cannot occur and CSMA/CD is disabled.", "2": "Only half duplex needs CSMA/CD; full duplex does not.", "3": "Half duplex definitely requires CSMA/CD to manage shared medium access and collisions."}, "explanation": "Half duplex — Devices share the medium and cannot transmit and receive at the same time, so CSMA/CD is required."}, {"id": 9, "type": "mcq", "text": "Which port type is typically used (often copper or fiber SFP) to connect a switch to another switch?", "options": ["Access port", "Console port", "Uplink port", "Management port"], "correct": 2, "wrongReasons": {"0": "Access ports connect end-user devices (PCs, printers, phones) in a single VLAN.", "1": "A Console port is used for out-of-band CLI configuration, not for forwarding network traffic between switches.", "3": "A Management port is for device administration only, not switch-to-switch traffic."}, "explanation": "Uplink port — Uplink ports (copper or fiber SFP) are used to interconnect switches (e.g., Access to Distribution/Core)."}, {"id": 10, "type": "mcq", "text": "What is the role of the Distribution layer in a 3-tier design?", "options": ["Connect end-user PCs directly", "Aggregate each building's Access switches and save long-haul fiber to the Core", "Replace the Core completely", "Act as a hub for the Access layer"], "correct": 1, "wrongReasons": {"0": "Connecting end-user PCs directly is the role of the Access layer, not the Distribution layer.", "2": "Replacing/merging the Core and Distribution layers is the 2-tier Collapsed Core design, not 3-tier.", "3": "Distribution switches perform intelligent switching/routing and policy enforcement, not hub-style flooding."}, "explanation": "Aggregate each building's Access switches and save long-haul fiber to the Core — Distribution sits between Access and Core to aggregate links and enforce policies."}, {"id": 11, "type": "mcq", "text": "A Collapsed Core (2-tier) design merges which two layers?", "options": ["Access + Distribution", "Access + Core", "Core + Distribution", "All three layers"], "correct": 2, "wrongReasons": {"0": "Access remains a separate layer for end devices; Core and Distribution are the two layers merged.", "1": "Distribution is not left alone with Access merged into Core.", "3": "A 2-tier design still keeps Access separate from the merged Core+Distribution layer."}, "explanation": "Core + Distribution — Collapsed Core combines Core and Distribution functions into a single tier for smaller networks."}, {"id": 12, "type": "mcq", "text": "Which design connects every Leaf to every Spine in a full mesh using Layer 3 routed ports?", "options": ["StackWise", "Collapsed Core", "Spine & Leaf", "Hub-and-spoke"], "correct": 2, "wrongReasons": {"0": "StackWise combines physical switches into one logical switch using stack cables, not a L3 Leaf-Spine mesh.", "1": "Collapsed Core is a 2-tier campus hierarchy (Access + Core/Distribution), not a Leaf-Spine data center fabric.", "3": "Hub-and-spoke has a single central hub, whereas every Leaf connects to every Spine in a mesh."}, "explanation": "Spine & Leaf — Every Leaf switch connects to every Spine switch via Layer 3 links, avoiding STP and ensuring predictable latency."}, {"id": 13, "type": "mcq", "text": "What does StackWise / VSS do?", "options": ["Splits one switch into many virtual hubs", "Combines multiple physical switches into one logical switch with shared management", "Converts a switch into a router", "Disables MAC learning"], "correct": 1, "wrongReasons": {"0": "It merges switches into one logical unit rather than splitting a switch into hubs.", "2": "StackWise/VSS is about switch virtualization/clustering, not converting a switch into a router.", "3": "MAC learning still works normally across the unified logical switch."}, "explanation": "Combines multiple physical switches into one logical switch with shared management — simplifying management and enabling cross-switch port-channels."}, {"id": 14, "type": "mcq", "text": "Where are Access Switches that connect directly to employee PCs usually placed?", "options": ["In the MDF only", "In the IDF on each floor", "Inside the servers", "At the ISP"], "correct": 1, "wrongReasons": {"0": "The MDF is the central server/core room; running every floor's PC cables back to the MDF wastes cabling and exceeds distance limits.", "2": "Switches are rack-mounted network devices, not installed inside servers.", "3": "Access switches are on-premises near end users, not at the ISP."}, "explanation": "In the IDF on each floor — Placing Access switches in each floor's IDF keeps horizontal Ethernet runs under 100 meters."}, {"id": 15, "type": "mcq", "text": "A switch receives a frame whose destination MAC is NOT in the CAM table. What does it do?", "options": ["Drops the frame", "Floods it out all ports except the one it arrived on", "Sends it back to the sender", "Sends it only to the router"], "correct": 1, "wrongReasons": {"0": "Switches only drop frames on errors/ACL/security violations, not simply because the destination MAC is unknown.", "2": "A switch never sends an unknown-unicast frame back out the ingress port where the sender is.", "3": "Layer 2 switches do not know where a router is for unknown Layer 2 MACs; they flood within the VLAN."}, "explanation": "Floods it out all ports except the one it arrived on — This unknown-unicast flooding lets the real destination receive it and reply so the switch can learn its MAC."}, {"id": 16, "type": "mcq", "text": "Which of the following statements about fiber optic cables is correct?", "options": ["Multi-Mode uses a laser and supports distances of tens of kilometers", "Single-Mode has a large core (~50–62.5 µm) and uses an LED", "Single-Mode has a small core (~8–10 µm), uses a laser, and is suitable for WAN", "Multi-Mode is more expensive than Single-Mode and provides higher bandwidth"], "correct": 2, "wrongReasons": {"0": "Multi-Mode uses an LED/VCSEL light source and is limited to shorter LAN/campus distances, not tens of kilometers.", "1": "A ~50–62.5 µm core with an LED describes Multi-Mode fiber, not Single-Mode.", "3": "Single-Mode optics/lasers are generally more expensive for long-haul and provide higher distance/bandwidth than Multi-Mode."}, "explanation": "Single-Mode has a small core (~8–10 µm), uses a laser, and is suitable for WAN — Its narrow core prevents modal dispersion over long distances."}, {"id": 17, "type": "mcq", "text": "A PC with a 1 Gbps NIC and a Cat6 cable connects to a switch port manually set to 10 Mbps. At what speed does the link run?", "options": ["1 Gbps", "100 Mbps", "10 Mbps", "The link will not come up"], "correct": 2, "wrongReasons": {"0": "Even though the NIC and Cat6 cable support 1 Gbps, the link cannot exceed the speed configured on the switch port.", "1": "The switch port is manually forced to 10 Mbps, so it will not negotiate 100 Mbps.", "3": "1 Gbps NICs are backward-compatible with 10 Mbps, so the link comes up at 10 Mbps (though duplex mismatch can happen if duplex is also hardcoded)."}, "explanation": "10 Mbps — Link speed is always limited to the lowest speed supported/configured on either end of the link."}, {"id": 18, "type": "mcq", "text": "Which of these is a valid speed to throttle a 100 Mbps port down to?", "options": ["70 Mbps", "55 Mbps", "99 Mbps", "10 Mbps"], "correct": 3, "wrongReasons": {"0": "Ethernet port speed settings only support standard IEEE increments (10 / 100 / 1000 / 10000 Mbps), not 70 Mbps.", "1": "55 Mbps is not a standard Ethernet interface speed.", "2": "99 Mbps is not a valid Ethernet speed setting."}, "explanation": "10 Mbps — Standard Ethernet interface speeds step in powers of 10 (10, 100, 1000 Mbps)."}, {"id": 19, "type": "mcq", "text": "A company in a single building needs a simple, low-cost design for a small-to-medium network. Which design fits best?", "options": ["3-tier with Distribution switches", "2-tier Collapsed Core", "Spine & Leaf with Leaf-to-Leaf links", "A hub-based network"], "correct": 1, "wrongReasons": {"0": "A full 3-tier design adds unnecessary hardware and cost for a single small-to-medium building.", "2": "Spine & Leaf is built for high-throughput data centers, and Leaf-to-Leaf links violate Spine & Leaf rules.", "3": "Hubs are obsolete, half-duplex only, and cause severe collisions."}, "explanation": "2-tier Collapsed Core — Merging Core and Distribution keeps the design simple and cost-effective for a single building."}, {"id": 20, "type": "mcq", "text": "An engineer connects Stack 1 on switch A to Stack 1 on switch B (1-to-1) when cabling a StackWise stack. What is wrong?", "options": ["Nothing, this is correct", "Stack ports must be cross-connected", "Stack cables must be fiber", "Stack cables carry power only"], "correct": 1, "wrongReasons": {"0": "Connecting Stack 1 to Stack 1 breaks the redundant StackWise ring topology.", "2": "StackWise uses dedicated copper stacking cables, not fiber.", "3": "StackWise data cables carry high-speed backplane data/control traffic (StackPower is separate)."}, "explanation": "Stack ports must be cross-connected — StackWise requires Stack 1 on one switch to connect to Stack 2 on the next switch to form a closed ring."}, {"id": 21, "type": "mcq", "text": "A data center wants to eliminate STP and use Layer 3 routed links. Which design and rule apply?", "options": ["Spine & Leaf; never connect Leaf-to-Leaf or Spine-to-Spine", "Spine & Leaf; never connect Leaf-to-Spine", "Collapsed Core; never connect Core-to-Access", "3-tier; never connect Distribution-to-Core"], "correct": 0, "wrongReasons": {"1": "Leaf-to-Spine links are the exact connections that form the Spine & Leaf fabric.", "2": "Core-to-Access is the fundamental connection in Collapsed Core.", "3": "Distribution-to-Core is required in a 3-tier campus design."}, "explanation": "Spine & Leaf; never connect Leaf-to-Leaf or Spine-to-Spine — All traffic flows Leaf → Spine → Leaf over L3 ECMP links without STP."}, {"id": 22, "type": "mcq", "text": "A campus has several buildings with long fiber runs back to the Core. Which design reduces long-haul fiber, and what is the maximum number of Distribution switches per building?", "options": ["3-tier; max 2", "2-tier; max 2", "3-tier; max 4", "Spine & Leaf; max 1"], "correct": 0, "wrongReasons": {"1": "A 2-tier design lacks a separate Distribution tier in each building, meaning every Access switch would need long-haul fiber to the Core.", "2": "Using more than 2 Distribution switches per building adds unnecessary cost and STP/routing complexity.", "3": "Spine & Leaf is for data centers, not multi-building campus distribution."}, "explanation": "3-tier; max 2 — Placing up to 2 redundant Distribution switches per building aggregates Access switches locally and minimizes long fiber runs to the Core."}, {"id": 23, "type": "tf", "text": "A Layer 2 switch makes its forwarding decisions based on IP addresses.", "correct": false, "explanation": "False — A Layer 2 switch forwards frames based on MAC addresses (Layer 2) in its CAM table, not IP addresses (Layer 3)."}, {"id": 24, "type": "tf", "text": "Full duplex is the default on switch ports and is auto-negotiated when a PC connects.", "correct": true, "explanation": "True — Modern switch ports and NICs use auto-negotiation by default and select full duplex at the highest common speed."}, {"id": 25, "type": "tf", "text": "A hub keeps a MAC address table to forward frames to the correct port.", "correct": false, "explanation": "False — A hub is a Layer 1 device with no MAC table; it repeats/floods every incoming signal out all other ports."}, {"id": 26, "type": "tf", "text": "RSTP (802.1w) reduces failover time from about 50 seconds to sub-second.", "correct": true, "explanation": "True — Classic STP (802.1D) takes ~30–50 seconds to converge, whereas RSTP (802.1w) converges in under a second."}, {"id": 27, "type": "tf", "text": "In a Spine & Leaf design, Spine-to-Spine links are recommended for redundancy.", "correct": false, "explanation": "False — Spine switches must never connect to each other (nor Leaf-to-Leaf); redundancy comes from every Leaf connecting to every Spine."}, {"id": 28, "type": "tf", "text": "Routed Access uses IP routing between layers and avoids Layer 2 STP issues.", "correct": true, "explanation": "True — Routed Access pushes Layer 3 routing down to the Access layer, eliminating Layer 2 loops and Spanning Tree blocking."}, {"id": 29, "type": "tf", "text": "Using a higher-category cable can raise a port's speed above what the port is configured for.", "correct": false, "explanation": "False — A better cable (e.g., Cat6a) cannot exceed the hardware or manually configured speed limit of the switch port or NIC."}, {"id": 30, "type": "tf", "text": "The main purpose of adding a Distribution layer is to aggregate Access switches and reduce long fiber runs to the Core.", "correct": true, "explanation": "True — The Distribution layer aggregates multiple Access switches in a building/area so only a pair of uplinks needs to run to the Core."}], "vlans-rstp-quiz-1": [{"id": 1, "type": "mcq", "text": "Which command enables RSTP on the switch?", "options": ["spanning-tree mode rstp", "spanning-tree rapid enable", "spanning-tree mode rapid-pvst", "spanning-tree portfast default"], "correct": 2, "wrongReasons": {"0": "Cisco IOS uses \"rapid-pvst\" as the keyword for RSTP (Per-VLAN), not \"rstp\".", "1": "\"spanning-tree rapid enable\" is not a valid Cisco IOS command.", "3": "\"spanning-tree portfast default\" enables PortFast on access ports, not RSTP globally."}, "explanation": "spanning-tree mode rapid-pvst — RSTP is enabled with spanning-tree mode rapid-pvst in global config."}, {"id": 2, "type": "mcq", "text": "Port f0/4 is in its default (dynamic) mode and the command switchport nonegotiate was rejected. What is the correct order?", "options": ["shutdown, then switchport nonegotiate", "switchport mode dynamic desirable, then switchport nonegotiate", "no switchport, then switchport nonegotiate", "switchport mode access, then switchport nonegotiate"], "correct": 3, "wrongReasons": {"0": "Shutting down the port does not change its dynamic mode; nonegotiate requires a static access or trunk mode.", "1": "Dynamic desirable is still a dynamic (negotiating) mode, so DTP cannot be disabled with nonegotiate.", "2": "\"no switchport\" turns the port into a Layer 3 routed port, where switchport commands do not apply."}, "explanation": "switchport mode access, then switchport nonegotiate — Set a static mode (access or trunk) first, then nonegotiate."}, {"id": 3, "type": "mcq", "text": "Which command lists the VLANs and the ports assigned to each?", "options": ["show mac-address-table", "show vlan brief", "show interface trunk", "show spanning-tree summary"], "correct": 1, "wrongReasons": {"0": "show mac-address-table displays learned MAC addresses and their ports, not the full VLAN list and port assignments.", "2": "show interface trunk only lists trunk links and allowed/active VLANs on trunks, not access port assignments.", "3": "show spanning-tree summary displays STP mode, timers, and portfast/guard status, not VLAN-to-port mappings."}, "explanation": "show vlan brief — show vlan brief displays VLANs and their member ports."}, {"id": 4, "type": "mcq", "text": "Which command lets you configure ports f0/3 and f0/4 together at once?", "options": ["interface range f0/3 - 4", "interface f0/3 - 4", "interface group f0/3 - 4", "interface all f0/3 - 4"], "correct": 0, "wrongReasons": {"1": "Without the \"range\" keyword, Cisco IOS expects a single interface ID.", "2": "\"interface group\" is not a valid IOS command for selecting multiple interfaces.", "3": "\"interface all\" is not a valid IOS command."}, "explanation": "interface range f0/3 - 4 — interface range applies the same configuration to several ports at once."}, {"id": 5, "type": "mcq", "text": "SW1's port is set to switchport mode dynamic auto. Which of these commands on SW2's port makes a trunk form?", "options": ["switchport mode dynamic auto", "switchport mode access", "switchport mode dynamic desirable", "switchport nonegotiate"], "correct": 2, "wrongReasons": {"0": "Dynamic Auto + Dynamic Auto stays Access because both sides are passive and wait for the other.", "1": "Static Access + Dynamic Auto results in an Access port, not a trunk.", "3": "switchport nonegotiate disables DTP (and requires static mode first); it does not actively negotiate a trunk."}, "explanation": "switchport mode dynamic desirable — Auto only becomes a trunk if the other side is Desirable or Trunk. Auto with Auto stays Access."}, {"id": 6, "type": "mcq", "text": "Which command places a port in VLAN 2 (once the port is in access mode)?", "options": ["switchport mode vlan 2", "switchport vlan 2", "switchport trunk vlan 2", "switchport access vlan 2"], "correct": 3, "wrongReasons": {"0": "\"switchport mode\" sets the operational mode (access, trunk, dynamic), not the VLAN ID.", "1": "\"switchport vlan 2\" is missing the \"access\" keyword.", "2": "\"switchport trunk vlan 2\" is not valid (trunks use \"switchport trunk allowed vlan\" or \"native vlan\")."}, "explanation": "switchport access vlan 2 — switchport access vlan 2 assigns the access port to the VLAN."}, {"id": 7, "type": "mcq", "text": "Which command enables PortFast on all access ports at once?", "options": ["switchport portfast default", "spanning-tree portfast default", "spanning-tree mode portfast", "spanning-tree portfast trunk"], "correct": 1, "wrongReasons": {"0": "PortFast is a Spanning Tree feature, so it starts with \"spanning-tree\", not \"switchport\".", "2": "\"spanning-tree mode\" sets the STP protocol version (e.g., rapid-pvst), not PortFast.", "3": "\"spanning-tree portfast trunk\" is an interface-level command for trunk ports (e.g., router-on-a-stick), not global default for access ports."}, "explanation": "spanning-tree portfast default — spanning-tree portfast default (global config) enables it on access ports."}, {"id": 8, "type": "mcq", "text": "Which command shows the active STP mode and whether PortFast default is enabled?", "options": ["show spanning-tree summary", "show spanning-tree root", "show vlan brief", "show interface trunk"], "correct": 0, "wrongReasons": {"1": "show spanning-tree root only shows Root Bridge IDs, costs, and root ports per VLAN.", "2": "show vlan brief only lists VLANs and assigned access ports.", "3": "show interface trunk displays trunk port encapsulation, status, and native/allowed VLANs."}, "explanation": "show spanning-tree summary — show spanning-tree summary displays the STP mode and the PortFast default status."}, {"id": 9, "type": "mcq", "text": "Which commands create VLAN 2 and name it HR?", "options": ["interface vlan 2, then name HR", "vlan name HR 2", "vlan 2, then name HR", "switchport vlan 2 name HR"], "correct": 2, "wrongReasons": {"0": "\"interface vlan 2\" creates/enters a Layer 3 SVI (management/routing interface), not the Layer 2 VLAN database.", "1": "Cisco IOS does not support creating and naming a VLAN in one \"vlan name HR 2\" command.", "3": "\"switchport\" commands are for physical switch ports in interface config mode, not creating VLANs."}, "explanation": "vlan 2, then name HR — vlan 2 enters VLAN config mode, where name HR sets the label."}, {"id": 10, "type": "mcq", "text": "SW1's f0/1 trunk had its native VLAN changed to 2 while SW2 still uses VLAN 1, and the console shows a native VLAN mismatch. Which command on SW1's f0/1 fixes it?", "options": ["switchport access vlan 1", "switchport trunk native vlan 1", "switchport mode trunk", "switchport nonegotiate"], "correct": 1, "wrongReasons": {"0": "switchport access vlan 1 changes the access VLAN (used only in access mode), not the trunk's native VLAN.", "2": "SW1's f0/1 is already in trunk mode; re-entering switchport mode trunk does not reset the native VLAN.", "3": "switchport nonegotiate stops DTP negotiation; it does not fix a native VLAN mismatch."}, "explanation": "switchport trunk native vlan 1 — switchport trunk native vlan 1 restores the same native VLAN on both ends of the trunk."}, {"id": 11, "type": "mcq", "text": "One VLAN is equal to what?", "options": ["One collision domain", "One trunk", "One broadcast domain", "One spanning tree"], "correct": 2, "wrongReasons": {"0": "Each switch port is its own collision domain; a VLAN groups multiple ports into a single broadcast domain.", "1": "A trunk is a link that carries multiple VLANs between switches, not a VLAN itself.", "3": "While PVST runs a spanning tree instance per VLAN, a VLAN fundamentally defines one Layer 2 broadcast domain."}, "explanation": "One broadcast domain — Golden rule: 1 VLAN = 1 broadcast domain."}, {"id": 12, "type": "mcq", "text": "On a trunk between SW1 and SW2, the Native VLAN is 2 on SW1 and 1 on SW2. What happens to frames from PC2 (VLAN 2) leaving SW1?", "options": ["They are sent tagged with VLAN 2 and arrive in VLAN 2", "They are sent untagged and land in VLAN 1 on SW2", "The trunk goes down completely", "They are dropped because the native VLAN must be VLAN 1"], "correct": 1, "wrongReasons": {"0": "Because VLAN 2 is SW1's Native VLAN, SW1 sends VLAN 2 frames untagged rather than tagged.", "2": "A native VLAN mismatch triggers CDP/STP warnings and leaks traffic, but does not physically bring the trunk down.", "3": "The native VLAN does not have to be VLAN 1; it can be changed, and frames are not dropped by SW1."}, "explanation": "They are sent untagged and land in VLAN 1 on SW2 — Native VLAN frames are untagged, so the peer places them in its own native VLAN (VLAN 1) - a VLAN leak."}, {"id": 13, "type": "mcq", "text": "What is the number of the default VLAN that all ports start in?", "options": ["0", "10", "99", "1"], "correct": 3, "wrongReasons": {"0": "VLAN 0 is reserved (priority-tagged frames) and is not a normal usable VLAN.", "1": "VLAN 10 is a user-created VLAN, not the factory default.", "2": "VLAN 99 is commonly used as a custom native/management VLAN by admins, not the factory default."}, "explanation": "1 — VLAN 1 is the default VLAN; it exists from the factory and cannot be deleted."}, {"id": 14, "type": "mcq", "text": "When should PortFast be enabled?", "options": ["On ports connected to PCs", "On trunks between switches", "On the Root Bridge only", "On any port without exception"], "correct": 0, "wrongReasons": {"1": "Enabling PortFast on inter-switch trunks skips STP listening/learning and can cause switching loops.", "2": "PortFast is an edge-port feature for end hosts, not tied to whether a switch is the Root Bridge.", "3": "PortFast should never be enabled on switch-to-switch links because it bypasses normal STP loop prevention."}, "explanation": "On ports connected to PCs — PortFast is for access ports only, so a PC can get a DHCP address without waiting."}, {"id": 15, "type": "mcq", "text": "What is the size of the 802.1Q tag?", "options": ["2 bytes", "8 bytes", "4 bytes", "30 bytes"], "correct": 2, "wrongReasons": {"0": "2 bytes is only half of the 802.1Q tag (just the TPID or TCI alone).", "1": "802.1Q uses a 4-byte tag inserted into the Ethernet header, not 8 bytes.", "3": "30 bytes is the overhead of Cisco ISL encapsulation (26-byte header + 4-byte FCS), not 802.1Q."}, "explanation": "4 bytes — 802.1Q adds 4 bytes (TPID 0x8100 + VLAN ID). The 30 bytes figure is ISL."}, {"id": 16, "type": "mcq", "text": "SW1 is Dynamic Auto and SW2 is Dynamic Auto. What is the result?", "options": ["Trunk", "Access", "Limited Connectivity", "The ports shut down"], "correct": 1, "wrongReasons": {"0": "At least one side must be Dynamic Desirable or static Trunk for DTP to form a trunk.", "2": "Both sides agree on Access mode, so normal single-VLAN connectivity works without mismatch.", "3": "DTP negotiation falling back to Access does not shut down the ports."}, "explanation": "Access — Both are passive and wait for each other, so no trunk forms and both stay Access."}, {"id": 17, "type": "mcq", "text": "What are VLAN IDs 1002 to 1005?", "options": ["Available to normal users", "Deletable like any VLAN", "The Extended range", "Reserved for Token Ring/FDDI and cannot be modified"], "correct": 3, "wrongReasons": {"0": "VLANs 1002–1005 are legacy reserved VLANs, not available for normal Ethernet user traffic.", "1": "They are built-in reserved VLANs and cannot be deleted or renamed.", "2": "The Extended VLAN range is 1006 to 4094, whereas 1002 to 1005 are reserved legacy VLANs."}, "explanation": "Reserved for Token Ring/FDDI and cannot be modified — They are reserved legacy VLANs and cannot be modified or deleted."}, {"id": 18, "type": "mcq", "text": "Where are VLANs stored on the switch?", "options": ["flash:vlan.dat", "startup-config only", "running-config only", "NVRAM only"], "correct": 0, "wrongReasons": {"1": "Normal-range VLANs (1–1005) are stored in flash:vlan.dat, not in startup-config (unless VTP transparent + extended VLANs).", "2": "VLAN definitions are saved persistently in flash:vlan.dat, not only in RAM (running-config).", "3": "NVRAM holds startup-config, whereas the VLAN database file vlan.dat resides in flash memory."}, "explanation": "flash:vlan.dat — VLANs live in flash:vlan.dat, not in startup-config."}, {"id": 19, "type": "mcq", "text": "PC1 is in VLAN 1 and PC2 is in VLAN 2, both on subnet 10.0.0.0/24. Why does the ping between them fail?", "options": ["The IP address is wrong", "The trunk is misconfigured", "Each VLAN is a separate broadcast domain at Layer 2", "The CAM table is empty"], "correct": 2, "wrongReasons": {"0": "Both PCs are on the same valid subnet (10.0.0.0/24), so the IP addressing itself is not the cause.", "1": "Even on a single switch with no trunk, devices in different VLANs cannot communicate without Layer 3 routing.", "3": "If they were in the same VLAN, the switch would simply flood ARP to learn the MACs; the VLAN boundary blocks Layer 2 traffic."}, "explanation": "Each VLAN is a separate broadcast domain at Layer 2 — VLANs isolate at Layer 2 even when the subnet is the same."}, {"id": 20, "type": "mcq", "text": "Which trunk encapsulation protocol is Cisco-proprietary and deprecated?", "options": ["802.1Q", "ISL", "STP", "RSTP"], "correct": 1, "wrongReasons": {"0": "802.1Q is the open IEEE standard trunking protocol currently used everywhere.", "2": "STP (Spanning Tree Protocol) prevents Layer 2 loops; it is not a trunk encapsulation protocol.", "3": "RSTP (Rapid STP) is a loop-prevention protocol, not a trunking encapsulation protocol."}, "explanation": "ISL — ISL is Cisco-only (30 bytes overhead) and does not support a native VLAN."}, {"id": 21, "type": "mcq", "text": "SW1 is Dynamic Auto and SW2 is Dynamic Desirable. What is the result?", "options": ["Trunk", "Access", "Limited Connectivity", "The ports shut down"], "correct": 0, "wrongReasons": {"1": "Dynamic Auto accepts trunking requests from Dynamic Desirable, so it does not stay Access.", "2": "Both ports negotiate the same trunk state cleanly via DTP, so there is no mode mismatch.", "3": "Valid DTP negotiation forms a trunk without shutting down the ports."}, "explanation": "Trunk — Desirable actively asks to trunk and Auto accepts, so a trunk forms."}, {"id": 22, "type": "mcq", "text": "Why is it dangerous to enable PortFast on a link between two switches?", "options": ["It shuts down the VLANs", "It changes the Native VLAN", "It disables CDP", "The port goes to Forwarding immediately and a loop may form"], "correct": 3, "wrongReasons": {"0": "PortFast does not shut down VLANs.", "1": "PortFast is a Spanning Tree port behavior and has no effect on the Native VLAN.", "2": "PortFast does not disable CDP (Cisco Discovery Protocol)."}, "explanation": "The port goes to Forwarding immediately and a loop may form — PortFast skips the STP delay, so connecting another switch can create a loop."}, {"id": 23, "type": "mcq", "text": "How many VLANs does an access port carry?", "options": ["All VLANs", "Only VLAN 1 and 2", "One VLAN", "4094 VLANs"], "correct": 2, "wrongReasons": {"0": "Carrying all/multiple VLANs is the job of a trunk port, not an access port.", "1": "An access port belongs to a single assigned data VLAN (not both VLAN 1 and 2).", "3": "4094 is the total VLAN ID space, which only trunks can carry."}, "explanation": "One VLAN — An access port carries a single VLAN (for PCs and printers)."}, {"id": 24, "type": "mcq", "text": "Which statement about the Native VLAN is correct?", "options": ["It is always sent tagged", "It is sent untagged and defaults to VLAN 1", "It is not supported in 802.1Q", "It must be VLAN 99"], "correct": 1, "wrongReasons": {"0": "By definition, Native VLAN frames are sent untagged across an 802.1Q trunk (unless native vlan tagging is explicitly enabled).", "2": "Native VLAN is specifically a feature of IEEE 802.1Q trunks (ISL did not have it).", "3": "VLAN 99 is just a common best-practice example; the default is VLAN 1."}, "explanation": "It is sent untagged and defaults to VLAN 1 — The Native VLAN is the only one sent without a tag; the default is VLAN 1."}, {"id": 25, "type": "mcq", "text": "SW1 is a static trunk and SW2 is a static access port. What is the result?", "options": ["Trunk", "Access", "Dynamic", "Limited Connectivity"], "correct": 3, "wrongReasons": {"0": "SW2 is forced to static access, so it cannot act as a trunk.", "1": "SW1 is forced to static trunk and sends tagged frames that SW2's access port cannot understand.", "2": "Neither port is in a dynamic mode."}, "explanation": "Limited Connectivity — Trunk against Access gives limited connectivity because tagged traffic breaks."}, {"id": 26, "type": "mcq", "text": "VLAN 2 is named HR on SW1 and Sales on SW2. What happens?", "options": ["It is the same VLAN and traffic passes, because matching is by ID", "They are treated as different VLANs", "The trunk goes down", "The switch automatically renames it to HR"], "correct": 0, "wrongReasons": {"1": "802.1Q tags carry only the 12-bit numeric VLAN ID (2), not the text name.", "2": "Mismatched VLAN names do not bring a trunk down or block traffic.", "3": "Without VTP, switches do not overwrite each other's local VLAN names."}, "explanation": "It is the same VLAN and traffic passes, because matching is by ID — The name is only a label; switches match VLANs strictly by ID."}, {"id": 27, "type": "mcq", "text": "SW1 is Dynamic Desirable and SW2 is static Access. What is the result?", "options": ["Trunk", "Limited Connectivity", "Access", "The port shuts down"], "correct": 2, "wrongReasons": {"0": "A Dynamic Desirable port cannot force a static Access port to become a trunk.", "1": "Because SW1 is dynamic (not static trunk), it adapts to SW2's static Access mode cleanly without a mismatch.", "3": "DTP simply settles on Access mode; the port stays up."}, "explanation": "Access — Desirable cannot force a trunk against a static access port, so both end up Access."}, {"id": 28, "type": "mcq", "text": "Why add nonegotiate to user ports?", "options": ["Make the link faster", "Allow more VLANs", "Turn on PortFast", "Block rogue trunks"], "correct": 3, "wrongReasons": {"0": "nonegotiate only disables DTP frames; it does not change link bandwidth or speed.", "1": "User access ports carry only one VLAN regardless of nonegotiate.", "2": "PortFast is enabled with \"spanning-tree portfast\", not \"switchport nonegotiate\"."}, "explanation": "Block rogue trunks — nonegotiate stops DTP, so a rogue switch cannot negotiate a trunk."}, {"id": 29, "type": "mcq", "text": "RSTP reduces failover time from about 50 seconds to what?", "options": ["30 seconds", "Under one second", "20 seconds", "5 minutes"], "correct": 1, "wrongReasons": {"0": "30 seconds is the classic 802.1D Forwarding Delay (Listening 15s + Learning 15s), not RSTP.", "2": "20 seconds is the classic 802.1D Max Age timer, not RSTP failover.", "3": "5 minutes (300 seconds) is the default MAC address table aging timer, not STP failover."}, "explanation": "Under one second — RSTP (802.1w) brings failover to under a second."}, {"id": 30, "type": "mcq", "text": "Which mode is passive and waits for the other side to start the trunk?", "options": ["Dynamic Auto", "Dynamic Desirable", "Static Trunk", "Nonegotiate"], "correct": 0, "wrongReasons": {"1": "Dynamic Desirable is active: it actively sends DTP frames to try to form a trunk.", "2": "Static Trunk (switchport mode trunk) forces trunking unconditionally rather than waiting passively.", "3": "Nonegotiate disables DTP negotiation completely."}, "explanation": "Dynamic Auto — Dynamic Auto is passive; Desirable actively tries to form a trunk."}], "last-quiz-vlans-rstp": [{"id": 1, "type": "mcq", "text": "Which command makes a port a static access port?", "options": ["switchport access mode", "switchport mode access", "switchport mode static", "switchport port-type access"], "correct": 1, "wrongReasons": {"0": "The correct IOS syntax puts \"mode\" before \"access\" (switchport mode access).", "2": "\"switchport mode static\" is not a valid Cisco IOS command.", "3": "\"port-type\" is not used in standard Cisco IOS switchport mode configuration."}, "explanation": "switchport mode access — switchport mode access sets the port to static access mode."}, {"id": 2, "type": "mcq", "text": "You want to harden an unused port. Which sequence is correct?", "options": ["shutdown, then switchport nonegotiate, then switchport mode access", "switchport nonegotiate, then switchport mode access, then shutdown", "switchport mode trunk, then switchport nonegotiate, then shutdown", "switchport mode access, then switchport nonegotiate, then shutdown"], "correct": 3, "wrongReasons": {"0": "switchport nonegotiate is rejected if run while the port is still in dynamic mode (before switchport mode access).", "1": "Running switchport nonegotiate before setting a static mode (access/trunk) will fail on a dynamic port.", "2": "Unused user ports must be placed in static access mode, not trunk mode."}, "explanation": "switchport mode access, then switchport nonegotiate, then shutdown — Set a static mode first, then nonegotiate (it is rejected on a dynamic port), then shut the port down until needed."}, {"id": 3, "type": "mcq", "text": "Which command enables RSTP on the switch?", "options": ["spanning-tree mode rapid-pvst", "spanning-tree mode rstp-pvst", "spanning-tree rapid-pvst enable", "spanning-tree portfast rapid"], "correct": 0, "wrongReasons": {"1": "Cisco IOS uses \"rapid-pvst\", not \"rstp-pvst\".", "2": "\"spanning-tree rapid-pvst enable\" is not a valid IOS command.", "3": "PortFast is separate from enabling RSTP globally."}, "explanation": "spanning-tree mode rapid-pvst — RSTP is enabled with spanning-tree mode rapid-pvst in global config."}, {"id": 4, "type": "mcq", "text": "Which command lets you check whether vlan.dat exists in flash?", "options": ["show vlan brief", "show running-config", "show flash:", "show interface trunk"], "correct": 2, "wrongReasons": {"0": "show vlan brief displays the VLANs and ports, not the files stored in flash memory.", "1": "show running-config does not list flash filesystem files like vlan.dat.", "3": "show interface trunk shows trunk link status and VLANs, not flash files."}, "explanation": "show flash: — show flash: lists the files in flash, including vlan.dat."}, {"id": 5, "type": "mcq", "text": "SW1's port is set to switchport mode dynamic desirable. On which setting for SW2's port will a trunk NOT form?", "options": ["switchport mode dynamic auto", "switchport mode trunk", "switchport mode dynamic desirable", "switchport mode access"], "correct": 3, "wrongReasons": {"0": "Dynamic Desirable + Dynamic Auto forms a trunk.", "1": "Dynamic Desirable + Static Trunk forms a trunk.", "2": "Dynamic Desirable + Dynamic Desirable forms a trunk."}, "explanation": "switchport mode access — Desirable forms a trunk with Auto, Trunk or Desirable, but never with a static access port."}, {"id": 6, "type": "mcq", "text": "Which global command turns on PortFast for every access port?", "options": ["spanning-tree portfast access", "spanning-tree portfast default", "switchport portfast default", "spanning-tree mode portfast"], "correct": 1, "wrongReasons": {"0": "The global keyword is \"default\", not \"access\".", "2": "PortFast is configured under \"spanning-tree\", not \"switchport\".", "3": "\"spanning-tree mode\" sets the STP mode (e.g., rapid-pvst), not PortFast."}, "explanation": "spanning-tree portfast default — spanning-tree portfast default enables PortFast on all access ports."}, {"id": 7, "type": "mcq", "text": "Which command makes a port a static trunk?", "options": ["switchport mode trunk", "switchport trunk enable", "switchport mode multi-vlan", "switchport trunk on"], "correct": 0, "wrongReasons": {"1": "\"switchport trunk enable\" is not a valid IOS command.", "2": "\"multi-vlan\" is not a valid switchport mode.", "3": "\"switchport trunk on\" is not valid IOS syntax."}, "explanation": "switchport mode trunk — switchport mode trunk sets the port to static trunk mode."}, {"id": 8, "type": "mcq", "text": "Which sequence fully wipes the VLAN database and the configuration for a factory reset?", "options": ["erase startup-config, then reload", "delete startup-config, then erase vlan.dat, then reload", "delete flash:vlan.dat, then erase startup-config, then reload", "erase flash:vlan.dat, then delete startup-config, then reload"], "correct": 2, "wrongReasons": {"0": "Erasing startup-config alone leaves flash:vlan.dat intact, so VLANs survive reload.", "1": "IOS uses \"delete\" for files in flash (flash:vlan.dat) and \"erase\" for startup-config.", "3": "\"erase\" is for NVRAM startup-config, while \"delete\" is used for flash:vlan.dat."}, "explanation": "delete flash:vlan.dat, then erase startup-config, then reload — VLANs live in flash:vlan.dat, so it must be deleted along with startup-config."}, {"id": 9, "type": "mcq", "text": "Which command makes a port actively ask its neighbor to form a trunk through DTP?", "options": ["switchport mode dynamic auto", "switchport mode dynamic desirable", "switchport mode access", "switchport nonegotiate"], "correct": 1, "wrongReasons": {"0": "Dynamic Auto is passive and only waits for the neighbor to initiate.", "2": "Static Access forces the port into access mode and does not ask to trunk.", "3": "nonegotiate disables DTP frames completely."}, "explanation": "switchport mode dynamic desirable — Dynamic Desirable actively sends DTP requests; Dynamic Auto only waits."}, {"id": 10, "type": "mcq", "text": "Which command puts an access port into VLAN 20?", "options": ["switchport vlan 20", "switchport mode vlan 20", "switchport access vlan 20", "switchport trunk vlan 20"], "correct": 2, "wrongReasons": {"0": "Missing the \"access\" keyword before \"vlan 20\".", "1": "\"switchport mode\" sets access/trunk/dynamic mode, not the VLAN ID.", "3": "\"switchport trunk vlan 20\" is not valid syntax."}, "explanation": "switchport access vlan 20 — switchport access vlan 20 assigns the access port to VLAN 20."}, {"id": 11, "type": "mcq", "text": "Which is a benefit of using VLANs?", "options": ["Higher cable speed", "No need for IP addresses", "Smaller broadcast domains", "Automatic loop prevention"], "correct": 2, "wrongReasons": {"0": "VLANs are logical Layer 2 segmentation and do not change physical cable speed.", "1": "Devices still need IP addresses (and a Layer 3 router/SVI to communicate across VLANs).", "3": "Loop prevention is handled by STP/RSTP, not VLANs."}, "explanation": "Smaller broadcast domains — VLANs split one switch into several broadcast domains, which reduces broadcast traffic."}, {"id": 12, "type": "mcq", "text": "SW1 is a static Trunk and SW2 is Dynamic Auto. What is the result?", "options": ["Trunk", "Access", "Limited Connectivity", "The ports shut down"], "correct": 0, "wrongReasons": {"1": "Static Trunk actively sends DTP frames (unless nonegotiate is set) and Dynamic Auto accepts, so it becomes a Trunk.", "2": "There is no mode mismatch because Dynamic Auto adapts to the static Trunk.", "3": "Valid DTP trunk negotiation keeps the ports up."}, "explanation": "Trunk — The trunk side sends DTP frames and Auto agrees, so a trunk forms."}, {"id": 13, "type": "mcq", "text": "Which port type connects a PC or a printer?", "options": ["Trunk", "ISL", "Native", "Access"], "correct": 3, "wrongReasons": {"0": "Trunk ports connect switches (or routers/servers needing multiple VLANs), not normal PCs/printers.", "1": "ISL is a deprecated trunking encapsulation protocol, not a port type for PCs.", "2": "Native VLAN is a property on a trunk port, not the port type used for end devices."}, "explanation": "Access — An access port carries a single VLAN and is used for end devices."}, {"id": 14, "type": "mcq", "text": "Why does erasing startup-config not remove the VLANs?", "options": ["They are kept in running-config only", "They are stored in flash:vlan.dat", "They are kept in the CAM table", "They are stored in the MAC address table"], "correct": 1, "wrongReasons": {"0": "If they were only in running-config (RAM), they would vanish on reload; instead they persist in flash:vlan.dat.", "2": "The CAM table stores learned MAC-to-port mappings dynamically, not VLAN definitions.", "3": "The MAC address table (CAM table) does not store the switch's VLAN database."}, "explanation": "They are stored in flash:vlan.dat — VLANs are stored in flash:vlan.dat, not in startup-config."}, {"id": 15, "type": "mcq", "text": "Which VLAN ID range is the normal range?", "options": ["2 - 1001", "1002 - 1005", "1006 - 4094", "0 - 1000"], "correct": 0, "wrongReasons": {"1": "1002 - 1005 are legacy reserved VLANs for Token Ring/FDDI.", "2": "1006 - 4094 is the Extended VLAN range.", "3": "VLAN 0 is reserved (not usable), and normal user VLANs go up to 1001."}, "explanation": "2 - 1001 — Normal is 2-1001; 1002-1005 is reserved; 1006-4094 is extended."}, {"id": 16, "type": "mcq", "text": "A Native VLAN mismatch exists on a trunk. Which symptoms appear?", "options": ["The trunk shuts down and VLAN 1 is deleted", "STP elects a new Root Bridge and PortFast turns off", "CDP warnings on the console and frames leaking between VLANs", "DTP switches the port to Access and clears the CAM table"], "correct": 2, "wrongReasons": {"0": "A native VLAN mismatch does not shut down the trunk or delete VLAN 1.", "1": "It does not turn off PortFast or force a Root Bridge election.", "3": "DTP does not revert a trunk to Access mode because of a native VLAN mismatch."}, "explanation": "CDP warnings on the console and frames leaking between VLANs — A mismatch triggers CDP native VLAN warnings and untagged frames can leak into another VLAN."}, {"id": 17, "type": "mcq", "text": "A PC takes a long time to get an IP address from DHCP after being plugged in. Which feature helps?", "options": ["ISL", "DTP", "Native VLAN", "PortFast"], "correct": 3, "wrongReasons": {"0": "ISL is a trunk encapsulation protocol and does not speed up STP port convergence.", "1": "DTP negotiates trunks between switches, not DHCP/STP wait times on access ports.", "2": "Native VLAN controls untagged trunk traffic, not STP forwarding delay."}, "explanation": "PortFast — PortFast moves an access port to forwarding immediately, skipping the STP delay."}, {"id": 18, "type": "mcq", "text": "What does RSTP stand for?", "options": ["Redundant Switch Trunking Protocol", "Rapid Spanning Tree Protocol", "Remote Switch Tagging Protocol", "Routed Spanning Tree Protocol"], "correct": 1, "wrongReasons": {"0": "RSTP is about Spanning Tree loop prevention, not Switch Trunking.", "2": "It is not a tagging protocol.", "3": "It operates at Layer 2 Spanning Tree, not Routed Spanning Tree."}, "explanation": "Rapid Spanning Tree Protocol — RSTP is the Rapid Spanning Tree Protocol (802.1w)."}, {"id": 19, "type": "mcq", "text": "Which pair of modes forms a trunk?", "options": ["Dynamic Auto and Dynamic Auto", "Dynamic Auto and Access", "Dynamic Auto and Dynamic Desirable", "Access and Dynamic Desirable"], "correct": 2, "wrongReasons": {"0": "Auto + Auto are both passive and remain Access.", "1": "Access forces the link to stay Access.", "3": "A static Access port refuses trunking even against Dynamic Desirable."}, "explanation": "Dynamic Auto and Dynamic Desirable — Desirable actively asks and Auto accepts, so a trunk forms."}, {"id": 20, "type": "mcq", "text": "Why is switchport nonegotiate rejected on a port that is still in its default dynamic mode?", "options": ["It needs a static mode (access or trunk) first", "It only works on trunk uplinks", "The port must be shut down first", "The VLAN must be created first"], "correct": 0, "wrongReasons": {"1": "nonegotiate works on static access ports too (to harden them against rogue trunks), not only trunks.", "2": "Shutting down the port does not allow nonegotiate while the port is still dynamic.", "3": "Creating a VLAN is unrelated to DTP nonegotiate validation."}, "explanation": "It needs a static mode (access or trunk) first — Set mode access or mode trunk first, then add nonegotiate."}, {"id": 21, "type": "mcq", "text": "Which STP version gives faster convergence?", "options": ["STP 802.1D", "ISL", "DTP", "RSTP 802.1w"], "correct": 3, "wrongReasons": {"0": "Classic STP 802.1D takes ~30–50 seconds to converge, much slower than RSTP.", "1": "ISL is a trunk encapsulation protocol, not an STP version.", "2": "DTP is a trunk negotiation protocol, not an STP version."}, "explanation": "RSTP 802.1w — RSTP reduces failover from about 50 seconds to under a second."}, {"id": 22, "type": "mcq", "text": "VLAN 10 is named IT on SW1 and Staff on SW2. How do the switches treat it?", "options": ["As two different VLANs", "As the same VLAN, because matching is by ID", "The trunk goes down", "SW2 renames it automatically"], "correct": 1, "wrongReasons": {"0": "802.1Q tags carry only the numeric VLAN ID (10), not the local text name.", "2": "Different local VLAN names do not bring down a trunk.", "3": "Without VTP, switches do not rename each other's local VLAN names."}, "explanation": "As the same VLAN, because matching is by ID — The name is only a label; switches match VLANs strictly by ID."}, {"id": 23, "type": "mcq", "text": "Which mode actively tries to form a trunk through DTP?", "options": ["Dynamic Desirable", "Dynamic Auto", "Static Access", "Nonegotiate"], "correct": 0, "wrongReasons": {"1": "Dynamic Auto is passive and waits for the peer.", "2": "Static Access prevents trunking.", "3": "Nonegotiate stops DTP negotiation."}, "explanation": "Dynamic Desirable — Desirable actively asks; Auto is passive."}, {"id": 24, "type": "mcq", "text": "What is the risk of enabling PortFast on a port connected to another switch?", "options": ["The VLANs are deleted", "The Native VLAN changes", "The port forwards immediately, so a loop can form", "DTP is disabled on the whole switch"], "correct": 2, "wrongReasons": {"0": "PortFast never deletes VLANs.", "1": "PortFast does not alter the Native VLAN.", "3": "PortFast does not disable DTP."}, "explanation": "The port forwards immediately, so a loop can form — PortFast skips the STP delay, so connecting another switch can create a loop."}, {"id": 25, "type": "mcq", "text": "A PC in VLAN 10 sends a broadcast. Where is it flooded?", "options": ["To every port on the switch", "To VLAN 20 only", "It is dropped by the switch", "Only to ports in VLAN 10"], "correct": 3, "wrongReasons": {"0": "VLANs isolate broadcasts; ports in other VLANs do not receive VLAN 10 broadcasts.", "1": "VLAN 20 is a separate broadcast domain and is isolated from VLAN 10.", "2": "Switches flood broadcasts within the same VLAN rather than dropping them."}, "explanation": "Only to ports in VLAN 10 — A VLAN is a broadcast domain, so the broadcast stays inside VLAN 10."}, {"id": 26, "type": "mcq", "text": "Can VLAN 1 be deleted?", "options": ["Yes, with no vlan 1", "No, it cannot be deleted", "Yes, after a reload", "Only on trunk ports"], "correct": 1, "wrongReasons": {"0": "Cisco IOS blocks deleting VLAN 1 (\"Default VLAN 1 may not be deleted\").", "2": "VLAN 1 is built-in from the factory and persists across reloads.", "3": "VLAN 1 cannot be deleted anywhere on the switch."}, "explanation": "No, it cannot be deleted — VLAN 1 is the factory default VLAN and cannot be deleted."}, {"id": 27, "type": "mcq", "text": "SW1 is Dynamic Auto and SW2 is static Access. What is the result?", "options": ["Access", "Trunk", "Limited Connectivity", "The ports shut down"], "correct": 0, "wrongReasons": {"1": "A static Access port never forms a trunk.", "2": "Because SW1 is Dynamic Auto, it adapts cleanly to SW2's static Access mode with no mismatch.", "3": "The ports remain up in Access mode."}, "explanation": "Access — The access side never trunks, so Auto stays Access."}, {"id": 28, "type": "mcq", "text": "PC2 and PC4 are both in VLAN 2 on different switches but cannot ping each other, and both access ports are correct. What is the likely cause?", "options": ["The Native VLAN is VLAN 1", "PortFast is disabled", "RSTP is enabled", "No trunk link carries VLAN 2 between the switches"], "correct": 3, "wrongReasons": {"0": "Native VLAN 1 is the normal default and does not block VLAN 2 tagged traffic across a properly configured trunk.", "1": "Disabling PortFast only adds initial STP delay (~30s), not permanent ping failure.", "2": "RSTP prevents loops and allows traffic normally."}, "explanation": "No trunk link carries VLAN 2 between the switches — Without a trunk, VLAN 2 traffic cannot cross between the switches."}, {"id": 29, "type": "mcq", "text": "How many VLANs can a trunk port carry?", "options": ["Only one", "Only two", "Multiple VLANs", "Only the Native VLAN"], "correct": 2, "wrongReasons": {"0": "Carrying only one VLAN is an access port, not a trunk.", "1": "Trunks are not limited to two VLANs.", "3": "A trunk carries all allowed tagged VLANs in addition to the Native VLAN."}, "explanation": "Multiple VLANs — A trunk carries multiple VLANs over one link."}, {"id": 30, "type": "mcq", "text": "SW1 is Dynamic Desirable and SW2 is static Trunk. What is the result?", "options": ["Access", "Trunk", "Limited Connectivity", "The ports shut down"], "correct": 1, "wrongReasons": {"0": "SW2 is a static Trunk and SW1 actively wants to trunk, so it will not stay Access.", "2": "Both sides operate as Trunk cleanly without a mismatch.", "3": "Valid trunk negotiation keeps the ports up."}, "explanation": "Trunk — Desirable negotiates with a trunk port and a trunk forms."}]};

function findExam(key) {
  key = String(key || '').trim();
  return EXAMS.find(function(e) { return e.id === key || e.label === key; }) || null;
}

function publicExam(ex) {
  return { id: ex.id, label: ex.label, duration: ex.duration,
           maxGrade: ex.maxGrade, open: ex.open,
           showAnswers: getShowAnswers(ex.id) };
}

function publicQuestions(examId) {
  const ex = findExam(examId);
  if (!ex) return [];
  const bank = QUESTION_BANK[ex.id] || [];
  return bank.map(function(q) {
    if (q.type === 'mcq') return { id: q.id, type: q.type, text: q.text, options: q.options };
    return { id: q.id, type: q.type, text: q.text };
  });
}

function scoreAnswers(examId, answers) {
  const bank = QUESTION_BANK[examId] || [];
  let correct = 0;
  bank.forEach(function(q) {
    const a = answers ? answers[String(q.id)] : undefined;
    if (a === undefined || a === null || a === '') return;
    if (q.type === 'mcq') { if (Number(a) === q.correct) correct++; }
    else if ((a === true || a === 'true') === q.correct) correct++;
  });
  return { correct: correct, total: bank.length };
}

function buildReview(examId, answers) {
  const bank = QUESTION_BANK[examId] || [];
  return bank.map(function(q) {
    const raw = answers ? answers[String(q.id)] : undefined;
    const hasAns = raw !== undefined && raw !== null && raw !== '';
    let userAnswer = null, isCorrect = false;
    if (q.type === 'mcq') {
      userAnswer = hasAns ? Number(raw) : null;
      isCorrect = hasAns && userAnswer === q.correct;
    } else {
      userAnswer = hasAns ? (raw === true || raw === 'true') : null;
      isCorrect = hasAns && userAnswer === q.correct;
    }
    return {
      id: q.id, type: q.type, text: q.text,
      options: q.type === 'mcq' ? q.options : undefined,
      userAnswer: userAnswer, correct: q.correct, isCorrect: isCorrect,
      explanation: q.explanation || '',
      wrongReason: (hasAns && q.type === 'mcq' && q.wrongReasons)
        ? (q.wrongReasons[String(userAnswer)] || q.wrongReasons[userAnswer] || '') : ''
    };
  });
}

// ── showAnswers flag, stored server-side (was localStorage in the browser) ──
function getShowAnswersMap() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('SHOW_ANSWERS') || '{}'); }
  catch (e) { return {}; }
}
function getShowAnswers(examId) {
  const map = getShowAnswersMap();
  if (map[examId] !== undefined) return !!map[examId];
  const ex = findExam(examId);
  return ex ? !!ex.showAnswers : false;
}

// ── student passwords: SHA-256 hash stored in Students!Password ──
function hashPassword(pw) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(pw), Utilities.Charset.UTF_8);
  return bytes.map(function(b) { const v = b < 0 ? b + 256 : b; return ('0' + v.toString(16)).slice(-2); }).join('');
}

function findStudentRow(studentId) {
  const sheet = getSheet('Students');
  if (!sheet || sheet.getLastRow() <= 1) return null;
  const data = sheet.getDataRange().getValues();
  const h = getHeaders(sheet);
  for (let i = 1; i < data.length; i++) {
    if (normalizeStudentId(data[i][h['ID']]) === normalizeStudentId(studentId)) {
      return { sheet: sheet, rowNum: i + 1, headers: h, row: data[i] };
    }
  }
  return null;
}

function verifyStudent(body) {
  const studentId = String(body.studentId || '').trim();
  if (!studentId) return { error: 'Student ID is required.' };
  const found = findStudentRow(studentId);
  if (!found) return { error: 'Invalid ID.' };
  const h = found.headers, row = found.row;
  const stored = h['Password'] !== undefined ? String(row[h['Password']] || '') : '';
  const id = String(row[h['ID']] || '').trim();
  const name = String(row[h['Name']] || '').trim();
  // No password set yet (migration): first login lets the student create one.
  if (!stored) return { ok: true, mustSetPassword: true, id: id, name: name };
  const password = String(body.password || '');
  if (!password) return { error: 'Password is required.' };
  if (hashPassword(password) !== stored) return { error: 'Incorrect password.' };
  return { ok: true, id: id, name: name };
}

function setStudentPassword(body) {
  const studentId = String(body.studentId || '').trim();
  const newPassword = String(body.newPassword || '');
  if (!studentId || newPassword.length < 4) return { error: 'Password must be at least 4 characters.' };
  const found = findStudentRow(studentId);
  if (!found) return { error: 'Student not found.' };
  const h = found.headers;
  const stored = h['Password'] !== undefined ? String(found.row[h['Password']] || '') : '';
  if (stored) {
    if (!body.oldPassword || hashPassword(String(body.oldPassword)) !== stored) {
      return { error: 'Current password is incorrect.' };
    }
  }
  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return { error: 'Server busy.' }; }
  try {
    found.sheet.getRange(found.rowNum, h['Password'] + 1).setValue(hashPassword(newPassword));
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function resetStudentPassword(body) {
  const studentId = String(body.studentId || '').trim();
  const newPassword = String(body.newPassword || '');
  const found = findStudentRow(studentId);
  if (!found) return { error: 'Student not found.' };
  const h = found.headers;
  if (h['Password'] === undefined) return { error: 'Password column missing. Run setupSheets() first.' };
  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return { error: 'Server busy.' }; }
  try {
    // Empty new password clears it: the student sets one on next login.
    found.sheet.getRange(found.rowNum, h['Password'] + 1)
      .setValue(newPassword ? hashPassword(newPassword) : '');
    return { ok: true };
  } finally { lock.releaseLock(); }
}


// Pre-seeded student roster (21 students)
const STUDENT_ROSTER = [
  { id: '47784', name: 'Mohammed Elsayed', email: '' },
  { id: '92169', name: 'Reem Abdelhamid',  email: '' },
  { id: '96125', name: 'Mostafa Haasan',   email: '' },
  { id: '31610', name: 'Mohamed Tamer',    email: '' },
  { id: '92545', name: 'Ziad khaled',      email: '' },
  { id: '95186', name: 'Menna Mosaad',     email: '' },
  { id: '11006', name: 'Khloud Mahdy',     email: '' },
  { id: '32755', name: 'Mariam Shaban',    email: '' },
  { id: '52345', name: 'Muhammed Fouad',   email: '' },
  { id: '22294', name: 'Nada Waleed',      email: '' },
  { id: '71430', name: 'Ahmed Mohamed',    email: '' },
  { id: '76903', name: 'Maryam Taha',      email: '' },
  { id: '38231', name: 'Sama Saber',       email: '' },
  { id: '40106', name: 'Bothina Atef',     email: '' },
  { id: '24055', name: 'Jana fahim',       email: '' },
  { id: '26087', name: 'Enas Ahmed',       email: '' },
  { id: '35206', name: 'Omar ibrahim',     email: '' },
  { id: '07174', name: 'Donia Ashraf',     email: '' },
  { id: '05375', name: 'Nesreen Hossam',   email: '' },
  { id: '39236', name: 'Mariam Hamdy',     email: '' },
  { id: '28937', name: 'Habiba saad',      email: '' },
];

// ───────────────────────────────────────────────────────────
//  SETUP — Run once manually from Apps Script editor
// ───────────────────────────────────────────────────────────
function setupSheets() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

  // ── Students sheet ──
  let studentsSheet = ss.getSheetByName('Students');
  if (!studentsSheet) {
    studentsSheet = ss.insertSheet('Students');
  }
  if (studentsSheet.getLastRow() === 0) {
    studentsSheet.appendRow(['ID', 'Name', 'Email', 'Password']);
    studentsSheet.getRange(1, 1, 1, 3).setFontWeight('bold')
      .setBackground('#003865').setFontColor('#ffffff');
  }

  // Seed roster if sheet is empty (only header row)
  if (studentsSheet.getLastRow() <= 1) {
    STUDENT_ROSTER.forEach(s => {
      studentsSheet.appendRow([s.id, s.name, s.email || '', '']);
    });
  }

  // Ensure the Password column exists on sheets created before this update
  if (studentsSheet.getLastRow() >= 1) {
    const _hh = getHeaders(studentsSheet);
    if (_hh['Password'] === undefined) {
      studentsSheet.getRange(1, 4).setValue('Password')
        .setFontWeight('bold').setBackground('#003865').setFontColor('#ffffff');
    }
  }

  // ── Grades sheet ──
  let gradesSheet = ss.getSheetByName('Grades');
  if (!gradesSheet) {
    gradesSheet = ss.insertSheet('Grades');
    gradesSheet.appendRow(['Student ID', 'Student Name', 'Assessment', 'Grade', 'Max Grade', 'Date', 'Notes']);
    gradesSheet.getRange(1, 1, 1, 7).setFontWeight('bold')
      .setBackground('#003865').setFontColor('#ffffff');
  }

  // ── Submissions sheet ──
  let subsSheet = ss.getSheetByName('Submissions');
  if (!subsSheet) {
    subsSheet = ss.insertSheet('Submissions');
    subsSheet.appendRow(['Name', 'Student ID', 'Email', 'Quiz Title', 'Score', 'Max Grade', 'Total Questions', 'Correct Answers', 'Time Taken (s)', 'Tab Switches', 'Submitted At', 'Answers JSON']);
    subsSheet.getRange(1, 1, 1, 12).setFontWeight('bold')
      .setBackground('#003865').setFontColor('#ffffff');
  }

  SpreadsheetApp.getUi().alert('✅ Setup complete! Sheets created and students seeded.');
}

// ───────────────────────────────────────────────────────────
//  doGet — Read + Write operations (POST redirects to GET in Apps Script)
// ───────────────────────────────────────────────────────────
function doGet(e) {
  const params  = e.parameter || {};
  const action  = params.action || '';
  const key     = params.key   || '';

  // ── If a JSON payload is passed (write-via-GET workaround) ──
  if (params.payload) {
    let body = {};
    try { body = JSON.parse(params.payload); } catch(err) {
      return jsonOut({ error: 'Invalid payload JSON.' });
    }
    return handleWrite(body);
  }

  // ── Read actions (require admin key via ?key=) ──
  // Student grade lookup & exam timers do NOT need adminKey (student-facing)
  if (action === 'getGrades') {
    const studentId = params.studentId || '';
    return jsonOut(getStudentGrades(studentId));
  }

  if (action === 'getExamTimers') {
    return jsonOut({ ok: true, examTimers: getExamTimersMap(), serverNow: Date.now() });
  }

  if (action === 'getExams') {
    return jsonOut({ ok: true, exams: EXAMS.map(publicExam) });
  }

  if (action === 'getQuestions') {
    const ex = findExam(params.examId || '');
    if (!ex) return jsonOut({ error: 'Unknown exam.' });
    return jsonOut({ ok: true, exam: publicExam(ex), questions: publicQuestions(ex.id) });
  }

  if (action === 'getReview') {
    return jsonOut(getStudentReview(params));
  }

  if (action === 'getSubmissionReview') {
    return jsonOut(getSubmissionReview(params));
  }

  if (key !== getAdminKey() || !getAdminKey()) {
    return jsonOut({ error: 'Unauthorized' });
  }

  if (action === 'getStudents') {
    return jsonOut(getStudents());
  }

  if (action === 'getSubmissions') {
    return jsonOut(getSubmissions());
  }

  if (action === 'getAllGrades') {
    return jsonOut(getAllGrades());
  }

  if (action === 'getExamEntries') {
    return jsonOut({ ok: true, entries: getExamEntriesList() });
  }

  return jsonOut({ error: 'Unknown action' });
}

// ───────────────────────────────────────────────────────────
//  handleWrite — shared write logic (called by doGet payload + doPost)
// ───────────────────────────────────────────────────────────
function handleWrite(body) {
  const action   = body.action   || '';
  const adminKey = body.adminKey || '';

  // submitQuiz & logExamEntry do NOT need adminKey (student-facing)
  if (action === 'submitQuiz')   return jsonOut(submitQuiz(body));
  if (action === 'logExamEntry') return jsonOut(logExamEntry(body));

  // loginStudent does NOT need adminKey
  if (action === 'loginStudent') return jsonOut(verifyStudent(body));

  // Students set their own password (only when none is set, or with the old one)
  if (action === 'setStudentPassword') return jsonOut(setStudentPassword(body));

  // All other writes need adminKey
  if (adminKey !== getAdminKey() || !getAdminKey()) {
    return jsonOut({ error: 'Unauthorized' });
  }

  if (action === 'setGrade')              return jsonOut(setGrade(body));
  if (action === 'deleteGrade')           return jsonOut(deleteGrade(body));
  if (action === 'updateSubmissionGrade') return jsonOut(updateSubmissionGrade(body));
  if (action === 'deleteSubmission')      return jsonOut(deleteSubmission(body));
  if (action === 'addStudent')            return jsonOut(addStudent(body));
  if (action === 'deleteStudent')         return jsonOut(deleteStudent(body));
  if (action === 'grantRetake')           return jsonOut(grantRetake(body));
  if (action === 'startExamTimer')        return jsonOut(startExamTimer(body));
  if (action === 'extendExamTimer')       return jsonOut(extendExamTimer(body));
  if (action === 'stopExamTimer')         return jsonOut(stopExamTimer(body));
  if (action === 'clearExamEntries')      return jsonOut(clearExamEntries());
  if (action === 'resetStudentPassword') return jsonOut(resetStudentPassword(body));
  if (action === 'setShowAnswers') {
    const map = getShowAnswersMap();
    map[String(body.examId || '')] = !!body.value;
    PropertiesService.getScriptProperties().setProperty('SHOW_ANSWERS', JSON.stringify(map));
    return jsonOut({ ok: true });
  }
  if (action === 'loginAdmin')            return jsonOut({ ok: true });

  return jsonOut({ error: 'Unknown action' });
}

// ───────────────────────────────────────────────────────────
//  doPost — Write operations (delegates to handleWrite)
// ───────────────────────────────────────────────────────────
function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents); } catch(err) {}
  return handleWrite(body);
}

// ───────────────────────────────────────────────────────────
//  HELPERS
// ───────────────────────────────────────────────────────────
function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet(name) {
  return SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(name);
}

function getHeaders(sheet) {
  if (sheet.getLastRow() === 0) return {};
  const row = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const map = {};
  row.forEach((h, i) => { map[h] = i; });
  return map;
}

// ───────────────────────────────────────────────────────────
//  READ: All grades for grade book (admin)
// ───────────────────────────────────────────────────────────
function getAllGrades() {
  // Manual grades
  const gs = getSheet('Grades');
  const manualGrades = [];
  if (gs && gs.getLastRow() > 1) {
    const data = gs.getDataRange().getValues();
    const h    = getHeaders(gs);
    data.slice(1).forEach((row, idx) => {
      manualGrades.push({
        rowNum:      idx + 2,
        studentId:   String(row[h['Student ID']]   || '').trim(),
        studentName: String(row[h['Student Name']] || '').trim(),
        assessment:  String(row[h['Assessment']]   || '').trim(),
        grade:       row[h['Grade']],
        maxGrade:    row[h['Max Grade']],
        date:        row[h['Date']] ? new Date(row[h['Date']]).toLocaleDateString('en-GB') : '',
        notes:       String(row[h['Notes']] || ''),
      });
    });
  }

  // Quiz submissions
  const ss = getSheet('Submissions');
  const submissions = [];
  if (ss && ss.getLastRow() > 1) {
    const data = ss.getDataRange().getValues();
    const h    = getHeaders(ss);
    data.slice(1).forEach((row, idx) => {
      submissions.push({
        rowNum:      idx + 2,
        studentId:   String(row[h['Student ID']] || '').trim(),
        name:        String(row[h['Name']]       || '').trim(),
        quizTitle:   String(row[h['Quiz Title']] || '').trim(),
        score:       row[h['Score']],
        maxGrade:    row[h['Max Grade']],
        submittedAt: row[h['Submitted At']] ? new Date(row[h['Submitted At']]).toLocaleDateString('en-GB') : '',
      });
    });
  }

  return { manualGrades, submissions };
}

// ───────────────────────────────────────────────────────────
//  READ: Students list
// ───────────────────────────────────────────────────────────
function getStudents() {
  const sheet = getSheet('Students');
  if (!sheet) return { students: [] };
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return { students: [] };
  const h = getHeaders(sheet);
  const students = data.slice(1).map(row => ({
    id:    String(row[h['ID']]   || '').trim(),
    name:  String(row[h['Name']] || '').trim(),
    email: String(row[h['Email']]|| '').trim(),
  })).filter(s => s.id);
  return { students };
}

// ───────────────────────────────────────────────────────────
//  READ: Student grades (by ID) — public (student portal)
//  Note: We use adminKey for validation but allow student
//        to access their own grades via portal with just ID
// ───────────────────────────────────────────────────────────
function normalizeStudentId(id) {
  return String(id || '').trim().replace(/^0+/, '') || '0';
}

function getStudentGrades(studentId) {
  if (!studentId) return { error: 'Student ID required' };
  const normId = normalizeStudentId(studentId);

  // Look up student name
  const studentsSheet = getSheet('Students');
  let studentName = '';
  if (studentsSheet) {
    const data = studentsSheet.getDataRange().getValues();
    const h    = getHeaders(studentsSheet);
    const row  = data.slice(1).find(r => normalizeStudentId(r[h['ID']]) === normId);
    if (row) studentName = String(row[h['Name']] || '');
  }

  // Also check Submissions for auto-submitted quiz scores and latest submission timestamps
  const subsSheet = getSheet('Submissions');
  const quizGrades = [];
  const submissionsByTitle = {};
  const submissionDetails = {};
  if (subsSheet && subsSheet.getLastRow() > 1) {
    const data = subsSheet.getDataRange().getValues();
    const h    = getHeaders(subsSheet);
    const attemptCounts = {};
    const studentRows = data.slice(1).filter(row => normalizeStudentId(row[h['Student ID']]) === normId);
    studentRows.forEach(row => {
      const title = String(row[h['Quiz Title']] || 'Quiz').trim();
      attemptCounts[title] = (attemptCounts[title] || 0) + 1;
    });
    const seenCounts = {};
    studentRows.forEach(row => {
      const title = String(row[h['Quiz Title']] || 'Quiz').trim();
      seenCounts[title] = (seenCounts[title] || 0) + 1;
      const attemptNum = seenCounts[title];
      const totalAttempts = attemptCounts[title];
      const attemptLabel = totalAttempts > 1 ? `Attempt ${attemptNum} of ${totalAttempts}` : '1 attempt';

      const subMs = row[h['Submitted At']] ? new Date(row[h['Submitted At']]).getTime() : 0;
      if (!submissionsByTitle[title] || subMs > submissionsByTitle[title]) {
        submissionsByTitle[title] = subMs;
      }
      const ansRaw = h['Answers JSON'] !== undefined ? String(row[h['Answers JSON']] || '') : '';
      let detailIdx = undefined;
      if (ansRaw) {
        try {
          if (!submissionDetails[title]) submissionDetails[title] = [];
          detailIdx = submissionDetails[title].length;
          submissionDetails[title].push({
            attemptNum,
            score:          Number(row[h['Score']] || 0),
            maxGrade:       Number(row[h['Max Grade']] || 0),
            correct:        Number(row[h['Correct Answers']] || 0),
            totalQuestions: Number(row[h['Total Questions']] || 0),
            timeTaken:      Number(row[h['Time Taken (s)']] || 0),
            submittedAt:    row[h['Submitted At']] ? new Date(row[h['Submitted At']]).toLocaleString('en-GB') : '',
            answers:        JSON.parse(ansRaw),
          });
        } catch(e) { detailIdx = undefined; }
      }
      quizGrades.push({
        assessment: title,
        grade:      row[h['Score']],
        maxGrade:   row[h['Max Grade']],
        date:       row[h['Submitted At']] ? new Date(row[h['Submitted At']]).toLocaleDateString('en-GB') : '',
        notes:      `${row[h['Correct Answers']]} / ${row[h['Total Questions']]} correct • ${attemptLabel}`,
        attemptIdx: detailIdx,
      });
    });
  }

  // Manual grades
  const gradesSheet = getSheet('Grades');
  const manualGrades = [];
  if (gradesSheet && gradesSheet.getLastRow() > 1) {
    const data = gradesSheet.getDataRange().getValues();
    const h    = getHeaders(gradesSheet);
    data.slice(1).forEach(row => {
      if (normalizeStudentId(row[h['Student ID']]) === normId) {
        manualGrades.push({
          assessment: String(row[h['Assessment']] || ''),
          grade:      row[h['Grade']],
          maxGrade:   row[h['Max Grade']],
          date:       row[h['Date']] ? new Date(row[h['Date']]).toLocaleDateString('en-GB') : '',
          notes:      String(row[h['Notes']] || ''),
        });
      }
    });
  }

  // Retake grants (max of ALL and specific studentId per examId)
  const retakeGrants = {};
  const retakesSheet = getSheet('Retakes');
  if (retakesSheet && retakesSheet.getLastRow() > 1) {
    const data = retakesSheet.getDataRange().getValues();
    const h    = getHeaders(retakesSheet);
    data.slice(1).forEach(row => {
      const target = String(row[h['Target']] || '').trim();
      const examId = String(row[h['Exam ID']] || '').trim();
      const grantedAt = Number(row[h['Granted At']] || 0);
      if (!examId || !grantedAt) return;
      if (target === 'ALL' || normalizeStudentId(target) === normId) {
        if (!retakeGrants[examId] || grantedAt > retakeGrants[examId]) {
          retakeGrants[examId] = grantedAt;
        }
      }
    });
  }

  if (!studentName && quizGrades.length === 0 && manualGrades.length === 0) {
    return { error: 'لم يتم العثور على هذا الرقم. تحقق من رقمك الجامعي.' };
  }

  return {
    student: { id: studentId, name: studentName || 'Student' },
    grades:  [...quizGrades, ...manualGrades],
    submissionsByTitle,
    submissionDetails,
    retakeGrants,
    examTimers: getExamTimersMap(),
    serverNow: Date.now(),
  };
}

// ───────────────────────────────────────────────────────────
//  READ: All quiz submissions (admin)
// ───────────────────────────────────────────────────────────
function getSubmissions() {
  const sheet = getSheet('Submissions');
  if (!sheet || sheet.getLastRow() <= 1) return { submissions: [] };
  const data = sheet.getDataRange().getValues();
  const h    = getHeaders(sheet);
  const submissions = data.slice(1).map((row, idx) => ({
    rowNum:         idx + 2,
    name:           String(row[h['Name']]            || ''),
    studentId:      String(row[h['Student ID']]      || ''),
    email:          String(row[h['Email']]           || ''),
    quizTitle:      String(row[h['Quiz Title']]      || ''),
    score:          row[h['Score']],
    maxGrade:       row[h['Max Grade']],
    totalQuestions: row[h['Total Questions']],
    correctAnswers: row[h['Correct Answers']],
    timeTaken:      row[h['Time Taken (s)']],
    tabSwitchCount: row[h['Tab Switches']],
    submittedAt:    row[h['Submitted At']] ? new Date(row[h['Submitted At']]).toLocaleString('en-GB') : '',
    answersJson:    h['Answers JSON'] !== undefined ? String(row[h['Answers JSON']] || '') : '',
  })).reverse(); // newest first
  return { submissions };
}


// ───────────────────────────────────────────────────────────
//  READ: Answer review for a student (server-enforced showAnswers)
// ───────────────────────────────────────────────────────────
function getStudentReview(params) {
  const studentId = String(params.studentId || '').trim();
  const exam = findExam(params.examId || '');
  if (!studentId || !exam) return { error: 'Missing student or exam.' };
  const sheet = getSheet('Submissions');
  if (!sheet || sheet.getLastRow() <= 1) return { error: 'No submissions yet.' };
  const data = sheet.getDataRange().getValues();
  const h = getHeaders(sheet);
  const rows = [];
  for (let i = 1; i < data.length; i++) {
    if (normalizeStudentId(data[i][h['Student ID']]) === normalizeStudentId(studentId)
        && String(data[i][h['Quiz Title']] || '').trim() === exam.label) {
      rows.push(data[i]);
    }
  }
  if (rows.length === 0) return { error: 'No submission found for this exam.' };
  let idx = Number(params.attempt);
  if (isNaN(idx) || idx < 0 || idx >= rows.length) idx = rows.length - 1;
  const row = rows[idx];
  let answers = {};
  try { answers = JSON.parse(String(row[h['Answers JSON']] || '{}')); } catch (e) { answers = {}; }
  const scored = scoreAnswers(exam.id, answers);
  const show = getShowAnswers(exam.id);
  return {
    ok: true, showAnswers: show,
    score: Number(row[h['Score']] || 0), maxGrade: Number(row[h['Max Grade']] || 0),
    correct: scored.correct, totalQuestions: scored.total,
    timeTaken: Number(row[h['Time Taken (s)']] || 0),
    attempts: rows.length, attemptIndex: idx,
    review: show ? buildReview(exam.id, answers) : null
  };
}

function getSubmissionReview(params) {
  const key = params.key || '';
  if (key !== getAdminKey() || !getAdminKey()) return { error: 'Unauthorized' };
  const rowNum = Number(params.rowNum);
  const sheet = getSheet('Submissions');
  if (!sheet || !rowNum || rowNum < 2 || rowNum > sheet.getLastRow()) return { error: 'Submission not found.' };
  const h = getHeaders(sheet);
  const row = sheet.getRange(rowNum, 1, 1, sheet.getLastColumn()).getValues()[0];
  const exam = findExam(String(row[h['Quiz Title']] || ''));
  if (!exam) return { error: 'Unknown exam for this submission.' };
  let answers = {};
  try { answers = JSON.parse(String(row[h['Answers JSON']] || '{}')); } catch (e) { answers = {}; }
  const scored = scoreAnswers(exam.id, answers);
  return {
    ok: true, showAnswers: true,
    score: Number(row[h['Score']] || 0), maxGrade: Number(row[h['Max Grade']] || 0),
    correct: scored.correct, totalQuestions: scored.total,
    timeTaken: Number(row[h['Time Taken (s)']] || 0),
    review: buildReview(exam.id, answers)
  };
}

// ───────────────────────────────────────────────────────────
//  WRITE: Submit quiz (student-facing, no admin key)
// ───────────────────────────────────────────────────────────
function submitQuiz(body) {
  const exam = findExam(body.examId || body.quizTitle || '');
  if (!exam) return { error: 'Unknown exam.' };
  const answers = body.answers || {};
  const scored = scoreAnswers(exam.id, answers);
  const maxGrade = exam.maxGrade || scored.total;
  const score = scored.total ? Math.round((scored.correct / scored.total) * maxGrade) : 0;

  const sheet = getSheet('Submissions');
  if (!sheet) return { error: 'Submissions sheet not found. Run setupSheets() first.' };

  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy, try again.' }; }

  try {
    const now = new Date();
    sheet.appendRow([
      body.name           || '',
      body.studentId      || '',
      body.email          || '',
      exam.label,
      score,
      maxGrade,
      scored.total,
      scored.correct,
      body.timeTaken      || 0,
      body.tabSwitchCount || 0,
      now,
      JSON.stringify(answers),
    ]);
    const lastRow = sheet.getLastRow();
    sheet.getRange(lastRow, 11).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    const show = getShowAnswers(exam.id);
    return {
      ok: true, score: score, correct: scored.correct,
      totalQuestions: scored.total, maxGrade: maxGrade, showAnswers: show,
      review: show ? buildReview(exam.id, answers) : null
    };
  } finally {
    lock.releaseLock();
  }
}


// ───────────────────────────────────────────────────────────
//  WRITE: Set / update a manual grade (admin)
// ───────────────────────────────────────────────────────────
function setGrade(body) {
  const { studentId, assessment, grade, notes } = body;
  if (!studentId || !assessment || grade === undefined) {
    return { error: 'Missing required fields.' };
  }

  // Look up student name
  const studentsSheet = getSheet('Students');
  let studentName = '';
  if (studentsSheet) {
    const data = studentsSheet.getDataRange().getValues();
    const h    = getHeaders(studentsSheet);
    const row  = data.slice(1).find(r => String(r[h['ID']]).trim() === String(studentId).trim());
    if (row) studentName = String(row[h['Name']] || '');
  }

  // Max grade now comes from the request body (flexible)
  const maxGrade = body.maxGrade !== undefined ? body.maxGrade : '';

  const sheet = getSheet('Grades');
  if (!sheet) return { error: 'Grades sheet not found. Run setupSheets() first.' };

  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy.' }; }

  try {
    // Check if entry already exists → update it
    if (sheet.getLastRow() > 1) {
      const data = sheet.getDataRange().getValues();
      const h    = getHeaders(sheet);
      const normId = normalizeStudentId(studentId);
      for (let i = 1; i < data.length; i++) {
        if (
          normalizeStudentId(data[i][h['Student ID']]) === normId &&
          String(data[i][h['Assessment']]).trim()     === String(assessment).trim()
        ) {
          // Update existing row
          sheet.getRange(i + 1, h['Grade'] + 1).setValue(grade);
          if (maxGrade !== '' && h['Max Grade'] !== undefined) {
            sheet.getRange(i + 1, h['Max Grade'] + 1).setValue(maxGrade);
          }
          sheet.getRange(i + 1, h['Notes'] + 1).setValue(notes || '');
          sheet.getRange(i + 1, h['Date']  + 1).setValue(new Date());
          return { ok: true, updated: true };
        }
      }
    }
    // Append new row
    sheet.appendRow([
      studentId,
      studentName,
      assessment,
      grade,
      maxGrade,
      new Date(),
      notes || '',
    ]);
    sheet.getRange(sheet.getLastRow(), 6).setNumberFormat('yyyy-mm-dd');
    return { ok: true, updated: false };
  } finally {
    lock.releaseLock();
  }
}

// ───────────────────────────────────────────────────────────
//  WRITE: Delete a specific manual grade (admin)
// ───────────────────────────────────────────────────────────
function deleteGrade(body) {
  const { studentId, assessment, rowNum } = body;
  const sheet = getSheet('Grades');
  if (!sheet || sheet.getLastRow() <= 1) return { error: 'Grades sheet empty.' };

  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy.' }; }

  try {
    const data = sheet.getDataRange().getValues();
    const h    = getHeaders(sheet);
    const normId = studentId ? normalizeStudentId(studentId) : '';
    const r = Number(rowNum);
    if (r >= 2 && r <= data.length) {
      const rowId = normalizeStudentId(data[r - 1][h['Student ID']]);
      const rowAs = String(data[r - 1][h['Assessment']] || '').trim();
      if ((!normId || rowId === normId) && (!assessment || rowAs === String(assessment).trim())) {
        sheet.deleteRow(r);
        return { ok: true };
      }
    }
    if (!normId || !assessment) return { error: 'Student ID and Assessment required.' };
    for (let i = data.length - 1; i >= 1; i--) {
      if (
        normalizeStudentId(data[i][h['Student ID']]) === normId &&
        String(data[i][h['Assessment']]).trim()     === String(assessment).trim()
      ) {
        sheet.deleteRow(i + 1);
        return { ok: true };
      }
    }
    return { error: 'Grade entry not found.' };
  } finally {
    lock.releaseLock();
  }
}

// ───────────────────────────────────────────────────────────
//  WRITE: Update a quiz submission grade (admin)
// ───────────────────────────────────────────────────────────
function updateSubmissionGrade(body) {
  const { rowNum, studentId, score, maxGrade } = body;
  if (!rowNum || score === undefined) return { error: 'rowNum and score are required.' };

  const sheet = getSheet('Submissions');
  if (!sheet || sheet.getLastRow() <= 1) return { error: 'Submissions sheet empty.' };

  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy.' }; }

  try {
    const r = Number(rowNum);
    if (r < 2 || r > sheet.getLastRow()) return { error: 'Submission row not found.' };
    const h = getHeaders(sheet);
    if (studentId) {
      const rowId = normalizeStudentId(sheet.getRange(r, h['Student ID'] + 1).getValue());
      if (rowId !== normalizeStudentId(studentId)) return { error: 'Row mismatch.' };
    }
    sheet.getRange(r, h['Score'] + 1).setValue(Number(score));
    if (maxGrade !== undefined && maxGrade !== '' && h['Max Grade'] !== undefined) {
      sheet.getRange(r, h['Max Grade'] + 1).setValue(Number(maxGrade));
    }
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// ───────────────────────────────────────────────────────────
//  WRITE: Delete a specific quiz submission (admin)
// ───────────────────────────────────────────────────────────
function deleteSubmission(body) {
  const { rowNum, studentId } = body;
  if (!rowNum) return { error: 'rowNum is required.' };

  const sheet = getSheet('Submissions');
  if (!sheet || sheet.getLastRow() <= 1) return { error: 'Submissions sheet empty.' };

  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy.' }; }

  try {
    const r = Number(rowNum);
    if (r < 2 || r > sheet.getLastRow()) return { error: 'Submission row not found.' };
    const h = getHeaders(sheet);
    if (studentId) {
      const rowId = normalizeStudentId(sheet.getRange(r, h['Student ID'] + 1).getValue());
      if (rowId !== normalizeStudentId(studentId)) return { error: 'Row mismatch.' };
    }
    sheet.deleteRow(r);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// ───────────────────────────────────────────────────────────
//  WRITE: Delete student (admin)
// ───────────────────────────────────────────────────────────
function deleteStudent(body) {
  const { studentId } = body;
  if (!studentId) return { error: 'Student ID required.' };
  const normId = normalizeStudentId(studentId);

  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy.' }; }

  try {
    let totalDeleted = 0;

    const deleteMatchingRows = (sheetName, colHeader) => {
      const sheet = getSheet(sheetName);
      if (!sheet || sheet.getLastRow() <= 1) return 0;
      const data = sheet.getDataRange().getValues();
      const h    = getHeaders(sheet);
      const colIdx = h[colHeader];
      if (colIdx === undefined) return 0;
      let count = 0;
      for (let i = data.length - 1; i >= 1; i--) {
        if (normalizeStudentId(data[i][colIdx]) === normId) {
          sheet.deleteRow(i + 1);
          count++;
        }
      }
      return count;
    };

    totalDeleted += deleteMatchingRows('Students', 'ID');
    totalDeleted += deleteMatchingRows('Grades', 'Student ID');
    totalDeleted += deleteMatchingRows('Submissions', 'Student ID');
    totalDeleted += deleteMatchingRows('Retakes', 'Target');

    if (totalDeleted === 0) {
      return { error: `Student ID ${studentId} not found.` };
    }
    return { ok: true, deletedRows: totalDeleted };
  } finally {
    lock.releaseLock();
  }
}

// ───────────────────────────────────────────────────────────
//  WRITE: Add student manually (admin)
// ───────────────────────────────────────────────────────────
function addStudent(body) {
  const { studentId, name, email } = body;
  const password = body.password || '';
  if (!studentId || !name) return { error: 'ID and Name are required.' };

  const sheet = getSheet('Students');
  if (!sheet) return { error: 'Students sheet not found.' };

  // Check for duplicate
  if (sheet.getLastRow() > 1) {
    const data = sheet.getDataRange().getValues();
    const h    = getHeaders(sheet);
    if (data.slice(1).some(r => String(r[h['ID']]).trim() === String(studentId).trim())) {
      return { error: `Student ID ${studentId} already exists.` };
    }
  }

  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy.' }; }
  try {
    sheet.appendRow([studentId, name, email || '', password ? hashPassword(password) : '']);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// ───────────────────────────────────────────────────────────
//  WRITE: Grant 1x retake for ALL or a specific student (admin)
// ───────────────────────────────────────────────────────────
function getOrCreateRetakesSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName('Retakes');
  if (!sheet) {
    sheet = ss.insertSheet('Retakes');
    sheet.appendRow(['Target', 'Exam ID', 'Exam Label', 'Granted At', 'Updated At']);
    sheet.getRange(1, 1, 1, 5).setFontWeight('bold')
      .setBackground('#003865').setFontColor('#ffffff');
  }
  return sheet;
}

function grantRetake(body) {
  const target    = String(body.target || '').trim();
  const examId    = String(body.examId || '').trim();
  const examLabel = String(body.examLabel || '').trim();
  if (!target || !examId) return { error: 'Target and Exam are required.' };

  const sheet = getOrCreateRetakesSheet();
  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy.' }; }

  try {
    const grantedAt = Date.now();
    const now = new Date();
    if (sheet.getLastRow() > 1) {
      const data = sheet.getDataRange().getValues();
      const h    = getHeaders(sheet);
      const normTarget = target === 'ALL' ? 'ALL' : normalizeStudentId(target);
      for (let i = 1; i < data.length; i++) {
        const rowTarget = String(data[i][h['Target']] || '').trim();
        const normRowTarget = rowTarget === 'ALL' ? 'ALL' : normalizeStudentId(rowTarget);
        const rowExam = String(data[i][h['Exam ID']] || '').trim();
        if (normRowTarget === normTarget && rowExam === examId) {
          sheet.getRange(i + 1, h['Exam Label'] + 1).setValue(examLabel);
          sheet.getRange(i + 1, h['Granted At'] + 1).setValue(grantedAt);
          sheet.getRange(i + 1, h['Updated At'] + 1).setValue(now);
          return { ok: true, grantedAt };
        }
      }
    }
    sheet.appendRow([target, examId, examLabel, grantedAt, now]);
    return { ok: true, grantedAt };
  } finally {
    lock.releaseLock();
  }
}

// ───────────────────────────────────────────────────────────
//  GLOBAL EXAM TIMERS (ScriptProperties)
// ───────────────────────────────────────────────────────────
function getExamTimersMap() {
  const raw = PropertiesService.getScriptProperties().getProperty('EXAM_TIMERS');
  if (!raw) return {};
  try { return JSON.parse(raw); } catch(e) { return {}; }
}

function startExamTimer(body) {
  const examId = String(body.examId || '').trim();
  const durationMin = Math.max(1, Number(body.duration) || 30);
  if (!examId) return { error: 'examId is required.' };

  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy.' }; }
  try {
    const timers = getExamTimersMap();
    const startedAt = Date.now();
    const endTime = startedAt + durationMin * 60 * 1000;
    timers[examId] = { startedAt, durationMin, endTime };
    PropertiesService.getScriptProperties().setProperty('EXAM_TIMERS', JSON.stringify(timers));
    return { ok: true, examTimers: timers, serverNow: startedAt };
  } finally {
    lock.releaseLock();
  }
}

function stopExamTimer(body) {
  const examId = String(body.examId || '').trim();
  if (!examId) return { error: 'examId is required.' };

  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy.' }; }
  try {
    const timers = getExamTimersMap();
    delete timers[examId];
    PropertiesService.getScriptProperties().setProperty('EXAM_TIMERS', JSON.stringify(timers));
    return { ok: true, examTimers: timers, serverNow: Date.now() };
  } finally {
    lock.releaseLock();
  }
}

function extendExamTimer(body) {
  const examId = String(body.examId || '').trim();
  const extraMin = Number(body.extraMinutes) || 0;
  if (!examId || extraMin <= 0) return { error: 'examId and positive extraMinutes are required.' };

  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy.' }; }
  try {
    const timers = getExamTimersMap();
    const t = timers[examId];
    if (!t) return { error: 'Exam timer is not active. Press Start first.' };
    const now = Date.now();
    const base = Math.max(now, Number(t.endTime) || now);
    t.endTime = base + extraMin * 60 * 1000;
    t.durationMin = (Number(t.durationMin) || 30) + extraMin;
    timers[examId] = t;
    PropertiesService.getScriptProperties().setProperty('EXAM_TIMERS', JSON.stringify(timers));
    return { ok: true, examTimers: timers, serverNow: now };
  } finally {
    lock.releaseLock();
  }
}

// ───────────────────────────────────────────────────────────
//  LIVE EXAM ENTRIES (Who entered the exam)
// ───────────────────────────────────────────────────────────
function getExamEntriesList() {
  const raw = PropertiesService.getScriptProperties().getProperty('EXAM_ENTRIES');
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch(e) { return []; }
}

function logExamEntry(body) {
  const studentId = String(body.studentId || '').trim();
  const studentName = String(body.studentName || '').trim();
  const examId = String(body.examId || '').trim();
  const examLabel = String(body.examLabel || '').trim();
  if (!studentId || !examId) return { error: 'studentId and examId required.' };

  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy.' }; }
  try {
    const entries = getExamEntriesList();
    const normId = normalizeStudentId(studentId);
    const now = Date.now();
    const existingIdx = entries.findIndex(e => normalizeStudentId(e.studentId) === normId && e.examId === examId);
    const prevEnteredAt = existingIdx >= 0 && entries[existingIdx].enteredAt ? entries[existingIdx].enteredAt : now;
    const item = {
      studentId,
      name: studentName || studentId,
      examId,
      examLabel: examLabel || examId,
      enteredAt: prevEnteredAt,
      updatedAt: now,
      answeredCount: Number(body.answeredCount) || 0,
      totalQuestions: Number(body.totalQuestions) || 0,
      lastQuestion: Number(body.lastQuestion) || 0,
      answeredNums: String(body.answeredNums || ''),
      skippedNums: String(body.skippedNums || ''),
    };
    if (existingIdx >= 0) {
      entries[existingIdx] = item;
    } else {
      entries.unshift(item);
    }
    if (entries.length > 200) entries.length = 200;
    PropertiesService.getScriptProperties().setProperty('EXAM_ENTRIES', JSON.stringify(entries));
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function clearExamEntries() {
  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch(e) { return { error: 'Server busy.' }; }
  try {
    PropertiesService.getScriptProperties().deleteProperty('EXAM_ENTRIES');
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}
