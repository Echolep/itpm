import { Canvas, DiffRect, rect, rrect } from "@shopify/react-native-skia";
import React from "react";
import { Dimensions, Platform, StyleSheet } from "react-native";

const { width, height } = Dimensions.get("window");

const innerDimension = 300;

const outerRect = rect(0, 0, width, height);
const innerRect = rect(
  width / 2 - innerDimension / 2,
  height / 2 - innerDimension / 2,
  innerDimension,
  innerDimension
);

if (!outerRect || !innerRect) {
  console.error("Failed to create rect objects");
}

const outer = outerRect ? rrect(outerRect, 0, 0) : null;
const inner = innerRect ? rrect(innerRect, 50, 50) : null;

if (!outer || !inner) {
  console.error("Failed to create rrect objects");
}

export const Overlay = () => {
  if (!outer || !inner) {
    return null;
  }

  return (
    <Canvas
      style={
        Platform.OS === "android" ? { flex: 1 } : StyleSheet.absoluteFillObject
      }
    >
      <DiffRect inner={inner} outer={outer} color="black" opacity={0.5} />
    </Canvas>
  );
};

export default Overlay;