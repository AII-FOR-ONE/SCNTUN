import { publicFeed, refreshFeeds } from "../../feeds";
export async function GET() {
  return Response.json(publicFeed(await refreshFeeds()));
}
