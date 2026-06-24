import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { RouteInstruction, InstructionAction } from "@indoor/algorithms";
import { IconSymbol } from "@/components/ui/icon-symbol";

// Per-action accent color — used for the top zone bg, progress fill, and primary button
const ACTION_COLOR: Record<InstructionAction, string> = {
  straight:        "#1cb89a",
  "turn-left":     "#3b82f6",
  "turn-right":    "#3b82f6",
  arrive:          "#16a34a",
  "take-stairs":   "#f97316",
  "take-elevator": "#f97316",
  "take-escalator":"#f97316",
};

const ACTION_LABEL: Record<InstructionAction, string> = {
  "turn-left":     "Turn left",
  "turn-right":    "Turn right",
  straight:        "Continue straight",
  arrive:          "You have arrived",
  "take-stairs":   "Take the stairs",
  "take-elevator": "Take the elevator",
  "take-escalator":"Take the escalator",
};

// SF Symbol name per directional action
type DirIconName =
  | "arrow.up"
  | "arrow.turn.up.left"
  | "arrow.turn.up.right"
  | "checkmark.circle.fill";

const ACTION_ICON: Partial<Record<InstructionAction, DirIconName>> = {
  straight:    "arrow.up",
  "turn-left": "arrow.turn.up.left",
  "turn-right":"arrow.turn.up.right",
  arrive:      "checkmark.circle.fill",
};

function DirectionIcon({ instruction, size = 30 }: { instruction: RouteInstruction; size?: number }) {
  const isFloorChange =
    instruction.action === "take-stairs" ||
    instruction.action === "take-elevator" ||
    instruction.action === "take-escalator";

  if (isFloorChange) {
    return (
      <View style={styles.dirFloorWrap}>
        <Image
          source={
            instruction.action === "take-elevator"
              ? require("@/assets/images/elevator-icon.png")
              : instruction.action === "take-escalator"
                ? require("@/assets/images/escalator-icon.png")
                : require("@/assets/images/stairs-icon.png")
          }
          style={styles.dirFloorImage}
        />
        <Text style={styles.dirFloorArrow}>
          {instruction.direction === "down" ? "↓" : "↑"}
        </Text>
      </View>
    );
  }

  const iconName = ACTION_ICON[instruction.action];
  if (iconName) {
    return <IconSymbol name={iconName} size={size} color="#ffffff" />;
  }
  return null;
}

function stepLabel(step: RouteInstruction): string {
  if (
    step.action === "take-stairs" ||
    step.action === "take-elevator" ||
    step.action === "take-escalator"
  ) {
    const dir = step.direction === "down" ? "↓" : "↑";
    return `${ACTION_LABEL[step.action]} ${dir}`;
  }
  return ACTION_LABEL[step.action];
}

interface Props {
  instruction: RouteInstruction;
  allSteps: RouteInstruction[];
  currentStepIndex: number;
  startName: string;
  destinationName: string;
  showRoute: boolean;
  hasNextStep: boolean;
  hasPrevStep: boolean;
  onToggleRoute: () => void;
  onNextStep: () => void;
  onPrevStep: () => void;
  onQrScan: () => void;
  onCancel: () => void;
  onCenterLocation: () => void;
  keepCentered: boolean;
}

export default function InstructionBanner({
  instruction,
  allSteps,
  currentStepIndex,
  startName,
  destinationName,
  showRoute,
  hasNextStep,
  hasPrevStep,
  onToggleRoute,
  onNextStep,
  onPrevStep,
  onQrScan,
  onCancel,
  onCenterLocation,
  keepCentered,
}: Props) {
  const [expanded, setExpanded] = useState(false);

  const accentColor = ACTION_COLOR[instruction.action];

  const isFloorChange =
    instruction.action === "take-stairs" ||
    instruction.action === "take-elevator" ||
    instruction.action === "take-escalator";

  const distanceText = isFloorChange
    ? (instruction.toFloorName ? `to ${instruction.toFloorName}` : null)
    : instruction.distanceMeters >= 1
      ? `in ${Math.round(instruction.distanceMeters)} m`
      : null;

  const totalSteps = allSteps.length;
  const progressPct = totalSteps <= 1
    ? 100
    : Math.round((currentStepIndex / (totalSteps - 1)) * 100);

  const isArrived = instruction.action === "arrive";

  return (
    <View style={styles.card}>

      {/* ── TOP ZONE (colored) ── */}
      <View style={[styles.topZone, { backgroundColor: accentColor }]}>

        {/* Controls row */}
        <View style={styles.topControls}>
          <Pressable hitSlop={12} onPress={() => setExpanded((v) => !v)} style={styles.expandHit}>
            <IconSymbol
              name={expanded ? "chevron.down" : "chevron.up"}
              size={16}
              color="rgba(255,255,255,0.75)"
            />
          </Pressable>
          <View style={styles.topButtons}>
            <Pressable
              style={[styles.topIconBtn, keepCentered && styles.topIconBtnActive]}
              onPress={onCenterLocation}
              hitSlop={8}
            >
              <Image
                source={require("@/assets/images/center-icon.png")}
                style={[styles.topCenterIcon, keepCentered && styles.topCenterIconActive]}
              />
            </Pressable>
            <Pressable style={styles.topIconBtn} onPress={onToggleRoute} hitSlop={8}>
              <IconSymbol
                name={showRoute ? "eye" : "eye.slash"}
                size={17}
                color="rgba(255,255,255,0.9)"
              />
            </Pressable>
            <Pressable style={styles.topCancelBtn} onPress={onCancel} hitSlop={8}>
              <Text style={styles.topCancelText}>✕</Text>
            </Pressable>
          </View>
        </View>

        {/* Instruction */}
        <View style={styles.instructionRow}>
          <View style={styles.dirCircle}>
            <DirectionIcon instruction={instruction} size={24} />
          </View>
          <View style={styles.instructionText}>
            <Text style={styles.actionText}>{ACTION_LABEL[instruction.action]}</Text>
            {distanceText ? (
              <Text style={styles.distanceText}>{distanceText}</Text>
            ) : null}
          </View>
        </View>

      </View>

      {/* ── STEPS LIST (expanded, white zone) ── */}
      {expanded ? (
        <View style={styles.stepsZone}>
          <ScrollView
            style={styles.stepsList}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {allSteps.map((step, i) => {
              const isCurrent = i === currentStepIndex;
              const isPast = i < currentStepIndex;
              const stepColor = ACTION_COLOR[step.action];
              return (
                <View
                  key={i}
                  style={[styles.stepRow, isCurrent && { backgroundColor: `${stepColor}18` }]}
                >
                  <View
                    style={[
                      styles.stepDot,
                      isCurrent && { backgroundColor: stepColor },
                      isPast && styles.stepDotPast,
                    ]}
                  />
                  <Text style={[styles.stepLabel, isCurrent && { color: stepColor, fontWeight: "700" }, isPast && styles.stepTextPast]}>
                    {stepLabel(step)}
                  </Text>
                  {step.distanceMeters >= 1 ? (
                    <Text style={[styles.stepDist, isPast && styles.stepTextPast]}>
                      {Math.round(step.distanceMeters)} m
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {/* ── BOTTOM ZONE (white) ── */}
      <View style={styles.bottomZone}>

        {/* Route summary + step counter */}
        <View style={styles.routeRow}>
          <Text style={styles.routeSummary} numberOfLines={1}>
            <Text style={styles.routeName}>{startName}</Text>
            <Text style={styles.routeArrow}> → </Text>
            <Text style={styles.routeName}>{destinationName}</Text>
          </Text>
          <Text style={[styles.stepCounter, { color: accentColor }]}>
            {currentStepIndex + 1} / {totalSteps}
          </Text>
        </View>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${progressPct}%` as `${number}%`, backgroundColor: accentColor },
            ]}
          />
        </View>

        {/* Primary buttons */}
        {isArrived ? (
          <View style={styles.navBtnRow}>
            {hasPrevStep ? (
              <Pressable
                style={[styles.prevBtn, { borderColor: "#16a34a" }]}
                onPress={onPrevStep}
              >
                <IconSymbol name="chevron.left.forwardslash.chevron.right" size={15} color="#16a34a" />
                <Text style={[styles.prevBtnText, { color: "#16a34a" }]}>Previous</Text>
              </Pressable>
            ) : null}
            <Pressable
              style={[styles.primaryBtn, { backgroundColor: "#16a34a", flex: 1 }]}
              onPress={onCancel}
            >
              <IconSymbol name="checkmark.circle.fill" size={19} color="#ffffff" />
              <Text style={styles.primaryBtnText}>Done</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.navBtnRow}>
            {hasPrevStep ? (
              <Pressable
                style={[styles.prevBtn, { borderColor: accentColor }]}
                onPress={onPrevStep}
              >
                <IconSymbol name="arrow.left.to.line" size={17} color={accentColor} />
                <Text style={[styles.prevBtnText, { color: accentColor }]}>Previous</Text>
              </Pressable>
            ) : null}
            <Pressable
              style={[
                styles.primaryBtn,
                { backgroundColor: accentColor },
                !hasNextStep && styles.primaryBtnDisabled,
                hasPrevStep && { flex: 1 },
              ]}
              onPress={hasNextStep ? onNextStep : undefined}
            >
              <Text style={styles.primaryBtnText}>Next Move</Text>
              <IconSymbol name="arrow.right.to.line" size={17} color="#ffffff" />
            </Pressable>
          </View>
        )}

        {/* QR secondary link */}
        <Pressable style={styles.qrLink} onPress={onQrScan}>
          <IconSymbol name="qrcode.viewfinder" size={18} color="#1cb89a" />
          <Text style={styles.qrLinkText}>Relocate with QR</Text>
        </Pressable>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 8,
  },

  // ── Top zone ──
  topZone: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 8,
  },
  topControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  expandHit: {
    padding: 4,
  },
  topButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  topIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  topCenterIcon: {
    width: 18,
    height: 18,
    tintColor: "rgba(255,255,255,0.9)",
  },
  topIconBtnActive: {
    backgroundColor: "rgba(255,255,255,0.45)",
  },
  topCenterIconActive: {
    tintColor: "#ffffff",
  },
  topCancelBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
  },
  topCancelText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  instructionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  dirCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  dirFloorWrap: {
    alignItems: "center",
    gap: 1,
  },
  dirFloorImage: {
    width: 26,
    height: 26,
    tintColor: "#ffffff",
  },
  dirFloorArrow: {
    fontSize: 13,
    fontWeight: "700",
    color: "#ffffff",
    lineHeight: 14,
  },
  instructionText: {
    flex: 1,
    gap: 4,
  },
  actionText: {
    fontSize: 17,
    fontWeight: "700",
    color: "#ffffff",
    lineHeight: 21,
  },
  distanceText: {
    fontSize: 13,
    fontWeight: "600",
    color: "rgba(255,255,255,0.85)",
  },

  // ── Steps zone ──
  stepsZone: {
    backgroundColor: "#ffffff",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e2e8f0",
  },
  stepsList: {
    maxHeight: 180,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#cbd5e1",
    flexShrink: 0,
  },
  stepDotPast: {
    backgroundColor: "#16a34a",
  },
  stepLabel: {
    flex: 1,
    fontSize: 14,
    color: "#0a3d30",
    fontWeight: "500",
  },
  stepTextPast: {
    color: "#94a3b8",
  },
  stepDist: {
    fontSize: 13,
    color: "#64748b",
    fontWeight: "500",
  },

  // ── Bottom zone ──
  bottomZone: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 10,
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  routeSummary: {
    flex: 1,
    fontSize: 13,
    color: "#64748b",
  },
  routeName: {
    fontWeight: "600",
    color: "#0a3d30",
  },
  routeArrow: {
    color: "#74b5a5",
  },
  stepCounter: {
    fontSize: 13,
    fontWeight: "700",
    marginLeft: 8,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "#e2e8f0",
    overflow: "hidden",
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  navBtnRow: {
    flexDirection: "row",
    gap: 8,
  },
  prevBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 13,
    borderWidth: 1.5,
    backgroundColor: "#ffffff",
  },
  prevBtnText: {
    fontSize: 14,
    fontWeight: "600",
  },
  primaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 13,
  },
  primaryBtnDisabled: {
    opacity: 0.45,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
  qrLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 11,
    borderRadius: 13,
    backgroundColor: "#e8f7f2",
  },
  qrLinkText: {
    fontSize: 15,
    color: "#1cb89a",
    fontWeight: "600",
  },
});
