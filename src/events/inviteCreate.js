const { Events } = require("discord.js");
const { getGuildInviteCache, inviteToRecord } = require("../utils/inviteTracker");

module.exports = {
  name: Events.InviteCreate,
  async execute(invite, client) {
    const cache = getGuildInviteCache(client, invite.guild.id);
    cache.set(invite.code, inviteToRecord(invite));
  },
};
