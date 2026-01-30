// Connection Lines Component - Visualizes P2P mesh network topology between drones

import { DroneState } from '@/types/swarm';

interface MeshVisibility {
  master: boolean;
  slave: boolean;
  phone: boolean;
  jamZone: boolean;
  connectivity: boolean;
}

interface ConnectionLinesProps {
  drones: DroneState[];
  masterId: string | null;
  meshVisibility?: MeshVisibility;
}

export function ConnectionLines({ drones, masterId, meshVisibility }: ConnectionLinesProps) {
  const activeDrones = drones.filter(d => d.health !== 'destroyed');

  // Build unique set of P2P connections from neighbor data
  const connections: { from: DroneState; to: DroneState; isMasterLink: boolean; signalStrength: number; isJammed: boolean }[] = [];
  const connectionSet = new Set<string>();

  activeDrones.forEach(drone => {
    drone.neighbors.forEach(neighbor => {
      const linkId = [drone.id, neighbor.droneId].sort().join('-');
      if (!connectionSet.has(linkId)) {
        connectionSet.add(linkId);
        const toDrone = activeDrones.find(d => d.id === neighbor.droneId);
        if (toDrone) {
          const isMasterLink = drone.id === masterId || neighbor.droneId === masterId;
          const isPhoneLink = drone.isPhoneAgent || toDrone.isPhoneAgent;
          const isJamLink = drone.isInJammingZone || toDrone.isInJammingZone;

          // Visibility filtering
          if (meshVisibility) {
            if (!meshVisibility.connectivity) return; // Main toggle
            if (isMasterLink && !meshVisibility.master) return;
            if (isPhoneLink && !meshVisibility.phone) return;
            if (isJamLink && !meshVisibility.jamZone) return;
            if (!isMasterLink && !isPhoneLink && !isJamLink && !meshVisibility.slave) return;
          }

          connections.push({
            from: drone,
            to: toDrone,
            isMasterLink,
            signalStrength: neighbor.signalStrength,
            isJammed: neighbor.isJammed,
          });
        }
      }
    });
  });

  return (
    <svg className="absolute inset-0 pointer-events-none">
      <defs>
        <linearGradient id="masterGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.8" />
          <stop offset="50%" stopColor="hsl(var(--primary))" stopOpacity="0.4" />
          <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id="peerGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity="0.4" />
          <stop offset="50%" stopColor="hsl(var(--accent))" stopOpacity="0.2" />
          <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id="jammedGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="hsl(var(--destructive))" stopOpacity="0.5" />
          <stop offset="50%" stopColor="hsl(var(--destructive))" stopOpacity="0.2" />
          <stop offset="100%" stopColor="hsl(var(--destructive))" stopOpacity="0.5" />
        </linearGradient>
      </defs>

      {connections.map(({ from, to, isMasterLink, signalStrength, isJammed }, idx) => {
        const strokeWidth = isMasterLink ? 2.5 : 1 + (signalStrength / 100);

        let strokeColor = '#22c55e'; // Green (Strong)
        if (isJammed || signalStrength < 40) strokeColor = '#ef4444'; // Red (Unstable)
        else if (signalStrength < 70) strokeColor = '#eab308'; // Yellow (Degraded)

        const isUnstable = isJammed || signalStrength < 40;

        return (
          <g key={`${from.id}-${to.id}-${idx}`}>
            <line
              x1={from.position.x}
              y1={from.position.y}
              x2={to.position.x}
              y2={to.position.y}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeDasharray={isUnstable ? '4 4' : isMasterLink ? 'none' : 'none'}
              className="transition-all duration-300"
              opacity={signalStrength / 100}
            >
              {isMasterLink && !isJammed && (
                <animate
                  attributeName="stroke-dashoffset"
                  from="0"
                  to="24"
                  dur="1s"
                  repeatCount="indefinite"
                />
              )}
            </line>

            {/* Signal strength indicator at midpoint */}
            {signalStrength < 50 && (
              <circle
                cx={(from.position.x + to.position.x) / 2}
                cy={(from.position.y + to.position.y) / 2}
                r="3"
                fill={isJammed ? 'hsl(var(--destructive))' : 'hsl(var(--warning))'}
                opacity={0.6}
                className="animate-pulse"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
