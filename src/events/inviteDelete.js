const { Events } = require("discord.js");
const { getGuildInviteCache } = require("../utils/inviteTracker");

module.exports = {
  name: Events.InviteDelete,
  async execute(invite, client) {
    const cache = getGuildInviteCache(client, invite.guild.id);
    cache.delete(invite.code);
  },
};
