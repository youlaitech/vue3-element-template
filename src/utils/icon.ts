/**
 * 本地 SVG 图标名
 *
 * @description
 * 取自 src/assets/icons 下的文件名，存入菜单时无前缀
 */
export const svgIconNames: string[] = Object.keys(import.meta.glob("../assets/icons/*.svg")).map(
  (path) => path.replace(/.*\/(.*)\.svg$/, "$1"),
);
