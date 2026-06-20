import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { RouteInstruction, InstructionAction } from "@indoor/algorithms";
import { IconSymbol } from "@/components/ui/icon-symbol";

const ARROW: Record<InstructionAction, string> = {
  "turn-left": "←",
  "turn-right": "→",
  straight: "↑",
  arrive: "★",
  "take-stairs": "↑",
  "take-elevator": "↑",
  "take-escalator": "↑",
};

function stepArrow(step: RouteInstruction): string {
  if (
    step.action === "take-stairs" ||
    step.action === "take-elevator" ||
    step.action === "take-escalator"
  ) {
    return step.direction === "down" ? "↓" : "↑";
  }
  return ARROW[step.action];
}

const ACTION_LABEL: Record<InstructionAction, string> = {
  "turn-left": "Turn left",
  "turn-right": "Turn right",
  straight: "Continue straight",
  arrive: "You have arrived",
  "take-stairs": "Take the stairs",
  "take-elevator": "Take the elevator",
  "take-escalator": "Take the escalator",
};

interface Props {
  instruction: RouteInstruction;
  allSteps: RouteInstruction[];
  currentStepIndex: number;
  startName: string;
  destinationName: string;
  showRoute: boolean;
  hasNextStep: boolean;
  onToggleRoute: () => void;
  onNextStep: () => void;
  onQrScan: () => void;
  onCancel: () => void;
}

export default function InstructionBanner({
  instruction,
  allSteps,
  currentStepIndex,
  startName,
  destinationName,
  showRoute,
  hasNextStep,
  onToggleRoute,
  onNextStep,
  onQrScan,
  onCancel,
}: Props) {
  const [expanded, setExpanded] = useState(false);

  const isFloorChange =
    instruction.action === "take-stairs" ||
    instruction.action === "take-elevator" ||
    instruction.action === "take-escalator";

  const distanceText = isFloorChange
    ? (instruction.toFloorName ? `to ${instruction.toFloorName}` : null)
    : instruction.distanceMeters >= 1
      ? `in ${Math.round(instruction.distanceMeters)} m`
      : null;

  return (
    <View style={styles.card}>
      {/* Expand handle */}
      <Pressable
        style={styles.expandHandle}
        hitSlop={12}
        onPress={() => setExpanded((v) => !v)}
      >
        <IconSymbol
          name={expanded ? "chevron.down" : "chevron.up"}
          size={16}
          color="#74b5a5"
        />
      </Pressable>

      {/* Full steps list (shown when expanded) */}
      {expanded ? (
        <>
          <ScrollView
            style={styles.stepsList}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {allSteps.map((step, i) => {
              const isCurrent = i === currentStepIndex;
              const isPast = i < currentStepIndex;
              return (
                <View
                  key={i}
                  style={[styles.stepRow, isCurrent && styles.stepRowCurrent]}
                >
                  <View
                    style={[
                      styles.stepDot,
                      isCurrent && styles.stepDotCurrent,
                      isPast && styles.stepDotPast,
                    ]}
                  />
                  <Text
                    style={[styles.stepArrow, isPast && styles.stepTextPast]}
                  >
                    {stepArrow(step)}
                  </Text>
                  <Text
                    style={[
                      styles.stepLabel,
                      isCurrent && styles.stepLabelCurrent,
                      isPast && styles.stepTextPast,
                    ]}
                    numberOfLines={1}
                  >
                    {ACTION_LABEL[step.action]}
                  </Text>
                  {step.distanceMeters >= 1 ? (
                    <Text
                      style={[styles.stepDist, isPast && styles.stepTextPast]}
                    >
                      {Math.round(step.distanceMeters)} m
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
          <View style={styles.divider} />
        </>
      ) : null}

      {/* Current instruction */}
      <View style={styles.header}>
        <View style={styles.instructionRow}>
          <View style={styles.arrowCircle}>
            {instruction.action === "take-stairs" ||
            instruction.action === "take-elevator" ||
            instruction.action === "take-escalator" ? (
              <View style={styles.floorChangeIconWrap}>
                <Image
                  source={
                    instruction.action === "take-elevator"
                      ? require("@/assets/images/elevator-icon.png")
                      : require("@/assets/images/stairs-icon.png")
                  }
                  style={styles.floorChangeIcon}
                />
                <Text style={styles.floorChangeArrow}>
                  {instruction.direction === "down" ? "↓" : "↑"}
                </Text>
              </View>
            ) : (
              <Text style={styles.arrowText}>{ARROW[instruction.action]}</Text>
            )}
          </View>
          <View style={styles.instructionText}>
            <Text style={styles.actionText}>
              {ACTION_LABEL[instruction.action]}
            </Text>
            {distanceText ? (
              <Text style={styles.distanceText}>{distanceText}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.headerButtons}>
          <Pressable
            style={styles.iconButton}
            hitSlop={8}
            onPress={onToggleRoute}
          >
            <IconSymbol
              name={showRoute ? "eye" : "eye.slash"}
              size={18}
              color="#1cb89a"
            />
          </Pressable>
          <Pressable style={styles.cancelButton} hitSlop={8} onPress={onCancel}>
            <Text style={styles.cancelText}>✕</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.divider} />

      {/* Route summary */}
      <Text style={styles.routeSummary} numberOfLines={1}>
        <Text style={styles.routeName}>{startName}</Text>
        <Text style={styles.routeArrow}> → </Text>
        <Text style={styles.routeName}>{destinationName}</Text>
      </Text>

      <View style={styles.divider} />

      {/* Action buttons */}
      <View style={styles.actionRow}>
        {instruction.action === "arrive" ? (
          <Pressable
            style={[styles.actionButton, styles.actionButtonDone]}
            onPress={onCancel}
          >
            <IconSymbol name="checkmark" size={18} color="#16a34a" />
            <Text
              style={[styles.actionButtonText, styles.actionButtonTextDone]}
            >
              Done
            </Text>
          </Pressable>
        ) : (
          <Pressable
            style={[
              styles.actionButton,
              !hasNextStep && styles.actionButtonDisabled,
            ]}
            onPress={hasNextStep ? onNextStep : undefined}
          >
            <IconSymbol
              name="arrow.right.to.line"
              size={18}
              color={hasNextStep ? "#1cb89a" : "#74b5a5"}
            />
            <Text
              style={[
                styles.actionButtonText,
                hasNextStep && styles.actionButtonTextActive,
              ]}
            >
              Next Move
            </Text>
          </Pressable>
        )}
        <View style={styles.actionButtonDivider} />
        <Pressable style={styles.actionButton} onPress={onQrScan}>
          <IconSymbol name="qrcode.viewfinder" size={18} color="#1cb89a" />
          <Text
            style={[styles.actionButtonText, styles.actionButtonTextActive]}
          >
            Relocate with QR
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  expandHandle: {
    alignItems: "center",
    paddingBottom: 2,
  },
  stepsList: {
    maxHeight: 180,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 7,
  },
  stepRowCurrent: {
    backgroundColor: "#e8f7ef",
    marginHorizontal: -4,
    paddingHorizontal: 4,
    borderRadius: 8,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#cbd5e1",
  },
  stepDotCurrent: {
    backgroundColor: "#1cb89a",
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  stepDotPast: {
    backgroundColor: "#16a34a",
  },
  stepArrow: {
    fontSize: 14,
    color: "#0a3d30",
    width: 18,
    textAlign: "center",
  },
  stepLabel: {
    flex: 1,
    fontSize: 14,
    color: "#0a3d30",
    fontWeight: "500",
  },
  stepLabelCurrent: {
    fontWeight: "700",
    color: "#1cb89a",
  },
  stepTextPast: {
    color: "#94a3b8",
  },
  stepDist: {
    fontSize: 13,
    color: "#64748b",
    fontWeight: "500",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  instructionRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  arrowCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#1cb89a",
    alignItems: "center",
    justifyContent: "center",
  },
  arrowText: {
    fontSize: 24,
    color: "#ffffff",
    lineHeight: 28,
  },
  floorChangeIconWrap: {
    alignItems: "center",
    gap: 1,
  },
  floorChangeIcon: {
    width: 26,
    height: 26,
    tintColor: "#ffffff",
  },
  floorChangeArrow: {
    fontSize: 13,
    fontWeight: "700",
    color: "#ffffff",
    lineHeight: 14,
  },
  instructionText: {
    flex: 1,
    gap: 3,
  },
  actionText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0a3d30",
  },
  distanceText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1cb89a",
  },
  headerButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#eef3f9",
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#ffe5e5",
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    color: "#c0392b",
    fontSize: 14,
    fontWeight: "700",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#e2e8f0",
  },
  routeSummary: {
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
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
  },
  actionButtonDivider: {
    width: 8,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#74b5a5",
  },
  actionButtonTextActive: {
    color: "#1cb89a",
  },
  actionButtonDisabled: {
    opacity: 0.5,
  },
  actionButtonDone: {
    backgroundColor: "#dcfce7",
  },
  actionButtonTextDone: {
    color: "#16a34a",
    fontWeight: "700",
  },
});
