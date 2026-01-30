import { DroneState, SwarmState, Target, FormationType, JammingZone } from '@/types/swarm';

export interface AIDecision {
    timestamp: number;
    type: 'formation_change' | 'role_swap' | 'target_reassignment' | 'threat_alert';
    description: string;
    affectedDroneIds?: string[];
    newFormation?: FormationType;
}

// AI Engine Configuration
const DECISION_INTERVAL_MS = 2000; // AI thinks every 2 seconds
const JAMMING_THRESHOLD_FOR_FORMATION_CHANGE = 3; // drones
const CRITICAL_BATTERY_THRESHOLD = 20;

export class AIDecisionEngine {
    private lastDecisionTime: number = 0;
    private isProcessing: boolean = false;

    public process(
        currentSwarm: SwarmState,
        onDecision: (decision: AIDecision) => void
    ): Partial<SwarmState> | null {
        const now = Date.now();
        if (now - this.lastDecisionTime < DECISION_INTERVAL_MS) return null;

        this.lastDecisionTime = now;
        this.isProcessing = true;

        const decisions: AIDecision[] = [];
        const updates: Partial<SwarmState> = {};
        const drones = [...currentSwarm.drones];

        // 1. ANALYZE THREATS & FORMATION
        // If multiple drones are jammed, spread the swarm out
        const jammedDrones = drones.filter(d => d.isInJammingZone);
        if (jammedDrones.length >= JAMMING_THRESHOLD_FOR_FORMATION_CHANGE && currentSwarm.formation !== 'circle') {
            updates.formation = 'circle';
            decisions.push({
                timestamp: now,
                type: 'formation_change',
                description: `High interference detected (${jammedDrones.length} drones jammed). Switching to CIRCLE formation to maximize mesh coverage.`,
                newFormation: 'circle'
            });
        }

        // 2. ROLE OPTIMIZATION
        // If a strategic role (Relay) is failing (low battery/jammed), swap with healthy drone
        const relays = drones.filter(d => d.task === 'relay');
        relays.forEach(relay => {
            if (relay.battery < CRITICAL_BATTERY_THRESHOLD || relay.isInJammingZone) {
                // Find a healthy idle candidate
                const candidate = drones.find(d =>
                    d.task === 'idle' &&
                    d.battery > 50 &&
                    !d.isInJammingZone &&
                    d.health === 'healthy'
                );

                if (candidate) {
                    // Swap roles
                    relay.task = 'idle';
                    candidate.task = 'relay';

                    decisions.push({
                        timestamp: now,
                        type: 'role_swap',
                        description: `Relay ${relay.id.replace('drone_', 'D')} compromised. Handing over relay duties to ${candidate.id.replace('drone_', 'D')}.`,
                        affectedDroneIds: [relay.id, candidate.id]
                    });
                }
            }
        });

        // 3. TARGET LOCK ADAPTATION
        // If a target is in a jamming zone, ensure assigned drone has enough battery
        currentSwarm.targets.forEach(target => {
            if (target.status === 'assigned' && target.assignedDroneId) {
                const drone = drones.find(d => d.id === target.assignedDroneId);
                const targetInJammer = isTargetInJammer(target, currentSwarm.jammingZones);

                if (drone && targetInJammer && drone.battery < 30) {
                    // Unassign dangerous mission from low battery drone
                    target.status = 'pending';
                    target.assignedDroneId = undefined;
                    drone.task = 'idle';

                    decisions.push({
                        timestamp: now,
                        type: 'target_reassignment',
                        description: `Aborting mission for ${drone.id.replace('drone_', 'D')} on Target ${target.id}. Battery too low for jamming penetrarion.`,
                        affectedDroneIds: [drone.id]
                    });
                }
            }
        });

        // Emit decisions
        decisions.forEach(d => onDecision(d));

        this.isProcessing = false;

        // Return updates if any structure changed (formation, targets)
        // Note: detailed drone updates (task swapping) are mutated in place in the clone, 
        // so we return the cloned array.
        if (decisions.length > 0) {
            updates.drones = drones;
            // updates.targets is updated by reference above if needed, but react needs new obj
            updates.targets = [...currentSwarm.targets];
            return updates;
        }

        return null;
    }
}

function isTargetInJammer(target: Target, zones: JammingZone[]): boolean {
    for (const zone of zones) {
        const dx = target.position.x - zone.center.x;
        const dy = target.position.y - zone.center.y;
        if (Math.sqrt(dx * dx + dy * dy) < zone.radius) return true;
    }
    return false;
}
