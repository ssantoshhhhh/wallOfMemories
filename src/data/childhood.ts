/**
 * Where the child's head is in each childhood photo, so the photo can be framed on the
 * face and the graduation cap placed on top. Values are fractions of the image:
 *   cx, cy  centre of the head (hair-top to chin)  ·  head  head width ÷ image width
 *   top     y of the top of the hair (optional, places the cap precisely)
 *   tilt    head tilt in degrees (optional)
 * Photos not listed fall back to DEFAULT_FOCUS.
 */
export interface Focus {
  cx: number
  cy: number
  head: number
  top?: number
  tilt?: number
}

export const DEFAULT_FOCUS: Focus = { cx: 0.5, cy: 0.3, head: 0.3 }

export const childhoodFocus: Record<string, Focus> = {
  '23B91A0722': { cx: 0.717, cy: 0.357, head: 0.208, top: 0.225 },
  '23B91A0739': { cx: 0.5, cy: 0.35, head: 0.46, top: 0.12, tilt: -3 },
  '23B91A0745': { cx: 0.49, cy: 0.243, head: 0.24, top: 0.087 },
  '24B95A0712': { cx: 0.532, cy: 0.162, head: 0.294, top: 0.07 },
  // measured with Apple Vision face detection (head ≈ 1.3 × face width, hair ≈ 0.62 face-heights above the brow)
  '23B91A0702': { cx: 0.558, cy: 0.403, head: 0.341, top: 0.105, tilt: 4 },
  '23B91A0703': { cx: 0.451, cy: 0.34, head: 0.188, top: 0.154, tilt: -1 },
  '23B91A0704': { cx: 0.499, cy: 0.334, head: 0.427, top: 0.134, tilt: -2 },
  '23B91A0709': { cx: 0.425, cy: 0.176, head: 0.495, top: 0.03 },
  '23B91A0710': { cx: 0.576, cy: 0.275, head: 0.316, top: 0.116, tilt: -2 },
  '23B91A0714': { cx: 0.493, cy: 0.137, head: 0.244, top: 0.049 },
  '23B91A0716': { cx: 0.478, cy: 0.387, head: 0.392, top: 0.061 },
  '23B91A0717': { cx: 0.537, cy: 0.367, head: 0.62, top: 0.194, tilt: -1 },
  '23B91A0718': { cx: 0.342, cy: 0.184, head: 0.561, top: 0.059, tilt: -3 },
  '23B91A0720': { cx: 0.597, cy: 0.194, head: 0.549, top: 0.093, tilt: -3 },
  '23B91A0721': { cx: 0.512, cy: 0.216, head: 0.261, top: 0.084, tilt: -1 },
  '23B91A0723': { cx: 0.496, cy: 0.585, head: 0.226, top: 0.453 },
  '23B91A0725': { cx: 0.527, cy: 0.465, head: 0.617, top: 0.176, tilt: -3 },
  '23B91A0726': { cx: 0.427, cy: 0.309, head: 0.595, top: 0.031 },
  '23B91A0728': { cx: 0.427, cy: 0.245, head: 0.259, top: 0.113, tilt: 7 },
  '23B91A0730': { cx: 0.432, cy: 0.186, head: 0.415, top: 0, tilt: -6 },
  '23B91A0731': { cx: 0.416, cy: 0.182, head: 0.293, top: 0.079, tilt: 2 },
  '23B91A0732': { cx: 0.392, cy: 0.261, head: 0.547, top: 0.16, tilt: -3 },
  '23B91A0735': { cx: 0.441, cy: 0.248, head: 0.331, top: 0.125, tilt: 3 },
  '23B91A0740': { cx: 0.471, cy: 0.321, head: 0.221, top: 0.21, tilt: -2 },
  '23B91A0746': { cx: 0.466, cy: 0.432, head: 0.321, top: 0.165, tilt: 5 },
  '23B91A0747': { cx: 0.433, cy: 0.251, head: 0.164, top: 0.174, tilt: -4 },
  '23B91A0748': { cx: 0.33, cy: 0.133, head: 0.257, top: 0.023, tilt: -3 },
  '23B91A0749': { cx: 0.453, cy: 0.296, head: 0.509, top: 0.074, tilt: -2 },
  '23B91A0750': { cx: 0.425, cy: 0.412, head: 0.185, top: 0.348, tilt: -4 },
  '23B91A0751': { cx: 0.462, cy: 0.351, head: 0.291, top: 0, tilt: -7 },
  '23B91A0752': { cx: 0.644, cy: 0.175, head: 0.538, top: 0.049, tilt: 2 },
  '23B91A0755': { cx: 0.49, cy: 0.263, head: 0.235, top: 0.153, tilt: -3 },
  '23B91A0757': { cx: 0.506, cy: 0.405, head: 0.323, top: 0.204, tilt: 3 },
  '23B91A0758': { cx: 0.478, cy: 0.225, head: 0.254, top: 0.108 },
  '24B95A0701': { cx: 0.507, cy: 0.275, head: 0.283, top: 0.196, tilt: 2 },
  '24B95A0705': { cx: 0.597, cy: 0.382, head: 0.311, top: 0.123, tilt: -2 },
  '24B95A0707': { cx: 0.521, cy: 0.166, head: 0.295, top: 0.045, tilt: -1 },
  '24B95A0709': { cx: 0.581, cy: 0.249, head: 0.233, top: 0.081, tilt: 4 },
  '23B91A0706': { cx: 0.447, cy: 0.154, head: 0.353, top: 0.042, tilt: 6 },
  '23B91A0713': { cx: 0.511, cy: 0.308, head: 0.387, top: 0.226, tilt: -1 },
  '23B91A0734': { cx: 0.512, cy: 0.487, head: 0.36, top: 0.222, tilt: 1 },
  '23B91A0711': { cx: 0.563, cy: 0.141, head: 0.342, top: 0.032, tilt: -2 },
  '23B91A0712': { cx: 0.527, cy: 0.141, head: 0.396, top: 0.001, tilt: -6 },
  '23B91A0736': { cx: 0.524, cy: 0.244, head: 0.143, top: 0.156, tilt: 1 },
  '23B91A0741': { cx: 0.502, cy: 0.286, head: 0.687, top: 0 },
  '23B91A0742': { cx: 0.53, cy: 0.199, head: 0.402, top: 0.011, tilt: 2 },
  '24B95A0702': { cx: 0.594, cy: 0.192, head: 0.485, top: 0.109, tilt: 1 },
  '24B95A0703': { cx: 0.555, cy: 0.183, head: 0.226, top: 0.077, tilt: 1 },
  '24B95A0706': { cx: 0.534, cy: 0.281, head: 0.184, top: 0.205, tilt: 4 },
  '24B95A0711': { cx: 0.54, cy: 0.137, head: 0.264, top: 0.045, tilt: 4 },
  '23B91A0724': { cx: 0.497, cy: 0.582, head: 0.09, top: 0.541, tilt: 1 },
}
