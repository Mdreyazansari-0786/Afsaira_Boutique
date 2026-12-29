// Made by `npm run share` in the backend. Change it there: src/shared/film.ts
/** The homepage film, as Cloudinary keeps it. */
export const filmLimits = { bytes: 100_000_000, seconds: 90 } as const;

export const filmSizes = { wide: "c_limit,w_1920,q_auto,vc_h264", small: "c_limit,w_900,q_auto:eco,vc_h264" } as const;

/** The film at a sensible size, and its first picture. */
export const filmAt = (url: string, small = false) => url.replace("/video/upload/", `/video/upload/${small ? filmSizes.small : filmSizes.wide}/`).replace(/\.\w+$/, ".mp4");
export const filmStill = (url: string, small = false) => url.replace("/video/upload/", `/video/upload/so_0,c_limit,w_${small ? 1000 : 2000},q_auto/`).replace(/\.\w+$/, ".jpg");
