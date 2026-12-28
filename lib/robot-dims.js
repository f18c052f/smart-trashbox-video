// 機体の寸法 [mm]。smart-trashbox-trial/trials/03-mobile-base/cad/params.py の値の写し（名前も同じ）。
// 座標: 中心が原点、上から見て X 右、Y 奥、Z 床から上。値を変えるときは params.py に合わせる。
(() => {
  const HOLE_AX = 24.0;
  const FLANGE_L = 43.0;
  const WHEEL_IN = 52.5;
  const WHEEL_OUT = 72.5;
  const R = 115.0; // params.py で「仮」
  const INNER_ROW_R = R - (WHEEL_IN + WHEEL_OUT) / 2;

  window.ROBOT = {
    FLANGE_T: 2.7,
    FLANGE_L,
    FLANGE_W: 40.0,
    FLANGE_BACK: (FLANGE_L - HOLE_AX) / 2,
    WHEEL_IN,
    WHEEL_OUT,
    MOUNT_Z: 65.0,
    WHEEL_D: 56.0,
    WHEEL_W: 23.4,
    GROUND_HUB: 17.0,
    GROUND_MOTOR: 21.0,
    PLATE_T: 6.0,
    R,
    WHEEL_DEG: { 0: 330.0, 1: 90.0, 2: 210.0 }, // 輪0 右手前、輪1 奥、輪2 左手前
    INNER_ROW_R,
    MOTOR_D: 37.0,
    MOTOR_BACK_MAX: 24.5,
    PLATE_SIZE: 170.0,
    PLATE_CORNER_R: 10.0,
    WIRE_HOLES: [[-55, 14], [55, 14]],
    WIRE_HOLE_D: 16.0,
  };
})();
