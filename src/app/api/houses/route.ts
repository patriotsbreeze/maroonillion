import houseList from "@content/verified/houses.json";

/** The page has the list itself now. This is for tabs that were open before that, and it is a plain file on the CDN. */
export const dynamic = "force-static";
export const GET = () => Response.json(houseList.houses);
