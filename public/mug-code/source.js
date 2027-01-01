/* the words of mug.js, as they are */
export const source = async () => (await (await fetch("mug.js")).text()).replace(/\n$/, "");
