import { Pressable, StyleSheet, Text, View } from "react-native";
import type { RouteInstruction, InstructionAction } from "@indoor/algorithms";
import { IconSymbol } from "@/components/ui/icon-symbol";

const ARROW: Record<InstructionAction, string> = {
  "turn-left": "←",
  "turn-right": "→",
  straight: "↑",
  arrive: "★",
};

const ACTION_LABEL: Record<InstructionAction, string> = {
  "turn-left": "Turn left",
  "turn-right": "Turn right",
  straight: "Continue straight",
  arrive: "You have arrived",
};

interface Props {
  instruction: RouteInstruction;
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
  startName,
  destinationName,
  showRoute,
  hasNextStep,
  onToggleRoute,
  onNextStep,
  onQrScan,
  onCancel,
}: Props) {
  const distanceText =
    instruction.distanceMeters >= 1
      ? `in ${Math.round(instruction.distanceMeters)} m`
      : null;

  return (
    <View style={styles.card}>
      {/* Instruction row */}
      <View style={styles.header}>
        <View style={styles.instructionRow}>
          <View style={styles.arrowCircle}>
            <Text style={styles.arrowText}>{ARROW[instruction.action]}</Text>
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
          <Pressable style={styles.iconButton} hitSlop={8} onPress={onToggleRoute}>
            <IconSymbol
              name={showRoute ? "eye" : "eye.slash"}
              size={18}
              color="#174c8f"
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
        <Text style={styles.routeArrow}>  →  </Text>
        <Text style={styles.routeName}>{destinationName}</Text>
      </Text>

      <View style={styles.divider} />

      {/* Action buttons */}
      <View style={styles.actionRow}>
        <Pressable
          style={[styles.actionButton, !hasNextStep && styles.actionButtonDisabled]}
          onPress={hasNextStep ? onNextStep : undefined}
        >
          <IconSymbol
            name="arrow.right.to.line"
            size={18}
            color={hasNextStep ? "#174c8f" : "#9aaec4"}
          />
          <Text style={[styles.actionButtonText, hasNextStep && styles.actionButtonTextActive]}>
            Next Move
          </Text>
        </Pressable>
        <View style={styles.actionButtonDivider} />
        <Pressable style={styles.actionButton} onPress={onQrScan}>
          <IconSymbol name="qrcode.viewfinder" size={18} color="#174c8f" />
          <Text style={[styles.actionButtonText, styles.actionButtonTextActive]}>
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
    paddingTop: 16,
    paddingBottom: 14,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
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
    backgroundColor: "#174c8f",
    alignItems: "center",
    justifyContent: "center",
  },
  arrowText: {
    fontSize: 24,
    color: "#ffffff",
    lineHeight: 28,
  },
  instructionText: {
    flex: 1,
    gap: 3,
  },
  actionText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#15273d",
  },
  distanceText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#174c8f",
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
    color: "#15273d",
  },
  routeArrow: {
    color: "#9aaec4",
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
    color: "#9aaec4",
  },
  actionButtonTextActive: {
    color: "#174c8f",
  },
  actionButtonDisabled: {
    opacity: 0.5,
  },
});
