const { Events } = require("discord.js");
const { restoreGiveaways } = require("../utils/giveawayManager");
const { cacheAllGuildInvites } = require("../utils/inviteTracker");

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(`🌊 Logged in as ${client.user.tag}`);

    try {
      await restoreGiveaways(client);
    } catch (error) {
      console.error("Failed to restore giveaways:", error);
    }

    try {
      await cacheAllGuildInvites(client);
      console.log("🐚 Invite cache ready.");
    } catch (error) {
      console.error("Failed to cache invites:", error);
    }
  },
};
