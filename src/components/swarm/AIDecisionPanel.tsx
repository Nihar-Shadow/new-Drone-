import { useState, useMemo } from 'react';
import { SwarmState, ElectionEvent } from '@/types/swarm';
import { cn } from '@/lib/utils';
import { Brain, Activity, ShieldAlert, Clock, ChevronRight, Zap } from 'lucide-react';

interface AIDecisionPanelProps {
    events: ElectionEvent[];
    swarm: SwarmState;
}

interface AnalysisReport {
    level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    assessment: string;
    action: string;
}

export function AIDecisionPanel({ events, swarm }: AIDecisionPanelProps) {
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [report, setReport] = useState<AnalysisReport | null>(null);

    // AI Events
    const aiEvents = useMemo(() => events.filter(e => e.details.startsWith('[AI]')), [events]);
    const latestEvent = aiEvents[0];

    // Calculated Real-time Stats
    const threatLevel = useMemo(() => {
        const jammed = swarm.drones.filter(d => d.isInJammingZone).length;
        if (jammed > 2) return 'CRITICAL';
        if (jammed > 0) return 'HIGH';
        if (swarm.targets.some(t => t.priority > 3 && t.status === 'assigned')) return 'MEDIUM';
        return 'LOW';
    }, [swarm]);

    const confidence = useMemo(() => {
        // Pseudo-random confidence that drops slightly with jamming
        const base = 98.4;
        const jammed = swarm.drones.filter(d => d.isInJammingZone).length;
        return (base - (jammed * 5.2)).toFixed(1);
    }, [swarm]);

    const handleAnalyze = () => {
        setIsAnalyzing(true);
        setTimeout(() => {
            setReport(generateThreatAssessment(swarm));
            setIsAnalyzing(false);
        }, 1000);
    };

    return (
        <div className="tactical-panel h-full flex flex-col overflow-hidden bg-card/50 backdrop-blur-sm border border-border/50 shadow-inner">

            {/* 1. AI STATUS (Compact Top Section) */}
            <div className="shrink-0 p-3 border-b border-border/40 bg-secondary/10 backdrop-blur-md flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <Brain className={cn("w-5 h-5 text-primary", isAnalyzing ? "animate-pulse" : "")} />
                        <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-success rounded-full border border-background animate-pulse" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[10px] font-mono font-bold text-foreground tracking-widest">
                            AI THREAT ANALYSIS
                        </span>
                        <div className="flex items-center gap-2 text-[9px] font-mono text-muted-foreground">
                            <span>ONLINE</span>
                            <span className="text-border">|</span>
                            <span>{confidence}% CONFIDENCE</span>
                        </div>
                    </div>
                </div>

                <button
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                    className={cn(
                        "text-[9px] font-mono px-3 py-1 rounded bg-primary/10 border border-primary/30 text-primary transition-all hover:bg-primary/20 active:scale-95 disabled:opacity-50 disabled:cursor-wait",
                        isAnalyzing && "animate-pulse"
                    )}
                >
                    {isAnalyzing ? "SCANNING..." : "ANALYZE"}
                </button>
            </div>

            {/* 2. CURRENT DECISION (Center - Visual Dominance) */}
            <div className="flex-1 relative flex flex-col items-center justify-center p-6 text-center overflow-hidden group">
                {/* Background ambient glow based on threat level */}
                <div className={cn(
                    "absolute inset-0 opacity-10 blur-3xl transition-colors duration-1000",
                    (report?.level || threatLevel) === 'CRITICAL' ? "bg-destructive" :
                        (report?.level || threatLevel) === 'HIGH' ? "bg-destructive" :
                            (report?.level || threatLevel) === 'MEDIUM' ? "bg-warning" : "bg-primary"
                )} />

                {report ? (
                    // Manual Analysis Report View - Strict Format
                    <div className="z-10 w-full flex flex-col items-center text-center space-y-4 animate-in zoom-in-95 duration-300">
                        {/* Threat Level */}
                        <div className={cn(
                            "text-3xl font-black font-mono tracking-[0.2em] uppercase drop-shadow-xl",
                            report.level === 'CRITICAL' || report.level === 'HIGH' ? "text-destructive" :
                                report.level === 'MEDIUM' ? "text-warning" : "text-primary"
                        )}>
                            {report.level}
                        </div>

                        {/* Report Body */}
                        <div className="w-full text-left space-y-3 bg-black/40 p-4 rounded-lg border border-border/50 backdrop-blur-sm">
                            <div className="text-xs leading-relaxed font-mono text-muted-foreground">
                                <span className="font-bold text-foreground uppercase tracking-wide mr-1.5">Assessment:</span>
                                {report.assessment}
                            </div>
                            <div className="text-xs leading-relaxed font-mono text-muted-foreground pt-2 border-t border-white/10">
                                <span className="font-bold text-primary uppercase tracking-wide mr-1.5">Action:</span>
                                {report.action}
                            </div>
                        </div>
                    </div>
                ) : (
                    // Live Monitoring View
                    <div className="z-10 space-y-4 w-full">
                        {/* Badge */}
                        <div className={cn(
                            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full border backdrop-blur-sm text-[10px] font-bold font-mono tracking-widest shadow-sm",
                            threatLevel === 'CRITICAL' || threatLevel === 'HIGH'
                                ? "bg-destructive/20 border-destructive/50 text-destructive"
                                : threatLevel === 'MEDIUM'
                                    ? "bg-warning/20 border-warning/50 text-warning"
                                    : "bg-primary/20 border-primary/50 text-primary"
                        )}>
                            <ShieldAlert className="w-3 h-3" />
                            <span>THREAT: {threatLevel}</span>
                        </div>

                        {/* Main Directive Text */}
                        <div className="space-y-1">
                            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest opacity-70">
                                Active Directive
                            </div>
                            <h2 className="text-xl md:text-2xl font-bold font-mono text-foreground leading-tight px-2 text-balance drop-shadow-md">
                                {latestEvent ? formatDirective(latestEvent.details) : "MONITORING SWARM TELEMETRY"}
                            </h2>
                        </div>

                        {/* Explanation */}
                        <div className="flex items-start justify-center gap-2 text-xs text-muted-foreground/80 font-mono max-w-[90%] mx-auto bg-background/40 p-2 rounded border border-border/30 text-left">
                            <Activity className="w-3 h-3 mt-0.5 shrink-0" />
                            <p className="text-balance leading-relaxed">
                                {latestEvent ? formatExplanation(latestEvent.details) : "System operating within normal parameters. No active anomalies detected."}
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* 3. DECISION LOG (Bottom - Scrollable) */}
            <div className="h-1/3 flex flex-col border-t border-border/50 bg-background/50">
                <div className="px-3 py-2 bg-secondary/20 border-b border-border/30 flex items-center justify-between text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                        <Clock className="w-3 h-3" />
                        Decision History
                    </span>
                    <span className="opacity-70">{aiEvents.length} EVENTS</span>
                </div>

                <div className="flex-1 overflow-auto tactical-scroll">
                    {aiEvents.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-[10px] text-muted-foreground italic opacity-50">
                            Awaiting initial AI heuristics...
                        </div>
                    ) : (
                        <div className="divide-y divide-border/20">
                            {aiEvents.map((event, i) => (
                                <div key={i} className="p-3 hover:bg-white/5 transition-colors group">
                                    <div className="flex items-baseline justify-between mb-1">
                                        <div className="text-[10px] font-mono text-primary font-bold flex items-center gap-1">
                                            <Zap className="w-3 h-3 opacity-70" />
                                            {formatDirective(event.details)}
                                        </div>
                                        <span className="text-[9px] font-mono text-muted-foreground opacity-60">
                                            {new Date(event.timestamp).toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' })}
                                        </span>
                                    </div>
                                    <div className="text-[10px] text-muted-foreground font-mono pl-4 border-l-2 border-border/30 group-hover:border-primary/50 transition-colors">
                                        {formatExplanation(event.details)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// Helpers
function formatDirective(details: string): string {
    const clean = details.replace('[AI]', '').trim();
    // Heuristic simple parser
    if (clean.includes('formation')) return "RECONFIGURING FORMATION";
    if (clean.includes('Role')) return "VIRTUAL ROLE SWAP";
    if (clean.includes('mission')) return "MISSION ABORT";
    return "SYSTEM ADAPTATION";
}

function formatExplanation(details: string): string {
    return details.replace('[AI]', '').trim();
}

function generateThreatAssessment(swarm: SwarmState): AnalysisReport {
    const jammedCount = swarm.drones.filter(d => d.isInJammingZone).length;
    const criticalBatteryCount = swarm.drones.filter(d => d.battery < 20).length;

    if (jammedCount > 0) {
        return {
            level: 'HIGH',
            assessment: `Signal degradation detected in ${jammedCount} units. Electronic countermeasures active.`,
            action: "INITIATE PERIMETER STANDOFF"
        };
    }
    if (criticalBatteryCount > 2) {
        return {
            level: 'MEDIUM',
            assessment: "Multiple power failures imminent.",
            action: "ROTATE SQUADRON LEADERS"
        };
    }
    return {
        level: 'LOW',
        assessment: "All telemetry nominal. Green board.",
        action: "MAINTAIN CURRENT HEADING"
    };
}
