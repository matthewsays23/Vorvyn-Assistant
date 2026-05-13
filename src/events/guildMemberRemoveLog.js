const { Events } = require("discord.js");
const {
  createLogEmbed,
  formatUser,
  sendLog,
  setUserThumbnail,
} = require("../utils/modLog");
const { markInviteLeave } = require("../utils/inviteTracker");

module.exports = {
  name: Events.GuildMemberRemove,
  async execute(member, client) {
    const inviteJoin = await markInviteLeave(member, client).catch((error) => {
      console.error("Invite leave tracking error:", error);
      return null;
    });

    const joinedAt = member.joinedTimestamp
      ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>`
      : "Unknown";

    const embed = setUserThumbnail(createLogEmbed(
      "Member Left",
      [
        `**User:** ${formatUser(member.user)}`,
        `**Invited By:** ${inviteJoin?.inviterId ? `<@${inviteJoin.inviterId}>` : "Unknown"}`,
        `**Joined:** ${joinedAt}`,
        `**Member Count:** ${member.guild.memberCount}`,
      ].join("\n")
    ), member.user);

    await sendLog(client, member.guild, embed);
  },
};
