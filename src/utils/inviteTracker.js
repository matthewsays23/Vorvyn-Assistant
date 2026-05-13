const INVITE_STATS_COLLECTION = "inviteStats";
const INVITE_JOINS_COLLECTION = "inviteJoins";

function ensureInviteCache(client) {
  if (!client.inviteCache) {
    client.inviteCache = new Map();
  }

  return client.inviteCache;
}

function getGuildInviteCache(client, guildId) {
  const cache = ensureInviteCache(client);

  if (!cache.has(guildId)) {
    cache.set(guildId, new Map());
  }

  return cache.get(guildId);
}

function inviteToRecord(invite) {
  return {
    code: invite.code,
    uses: invite.uses || 0,
    inviterId: invite.inviter?.id || null,
  };
}

async function fetchGuildInvites(guild) {
  return guild.invites.fetch().catch((error) => {
    console.error(`Failed to fetch invites for ${guild.id}:`, error);
    return null;
  });
}

async function cacheGuildInvites(client, guild) {
  const invites = await fetchGuildInvites(guild);
  if (!invites) return false;

  const guildCache = new Map();

  for (const invite of invites.values()) {
    guildCache.set(invite.code, inviteToRecord(invite));
  }

  ensureInviteCache(client).set(guild.id, guildCache);
  return true;
}

async function cacheAllGuildInvites(client) {
  const guilds = await client.guilds.fetch();

  for (const partialGuild of guilds.values()) {
    const guild = await client.guilds.fetch(partialGuild.id).catch(() => null);
    if (!guild) continue;

    await cacheGuildInvites(client, guild);
  }
}

async function trackMemberInvite(member, client) {
  const before = getGuildInviteCache(client, member.guild.id);
  const afterInvites = await fetchGuildInvites(member.guild);
  if (!afterInvites) return null;

  let usedInvite = null;

  for (const invite of afterInvites.values()) {
    const cachedInvite = before.get(invite.code);
    const previousUses = cachedInvite?.uses || 0;
    const currentUses = invite.uses || 0;

    if (currentUses > previousUses) {
      usedInvite = invite;
      break;
    }
  }

  const refreshedCache = new Map();
  for (const invite of afterInvites.values()) {
    refreshedCache.set(invite.code, inviteToRecord(invite));
  }
  ensureInviteCache(client).set(member.guild.id, refreshedCache);

  if (!usedInvite?.inviter?.id) return null;
  if (usedInvite.inviter.id === member.user.id) return null;

  const stats = client.db.collection(INVITE_STATS_COLLECTION);
  const joins = client.db.collection(INVITE_JOINS_COLLECTION);
  const now = Date.now();

  await joins.updateOne(
    {
      guildId: member.guild.id,
      memberId: member.id,
    },
    {
      $set: {
        guildId: member.guild.id,
        memberId: member.id,
        inviterId: usedInvite.inviter.id,
        inviteCode: usedInvite.code,
        joinedAt: now,
      },
      $unset: {
        leftAt: "",
      },
    },
    { upsert: true }
  );

  await stats.updateOne(
    {
      guildId: member.guild.id,
      userId: usedInvite.inviter.id,
    },
    {
      $inc: {
        total: 1,
        regular: 1,
      },
      $set: {
        lastInviteCode: usedInvite.code,
        lastInvitedUserId: member.id,
        lastJoinedAt: now,
      },
      $setOnInsert: {
        guildId: member.guild.id,
        userId: usedInvite.inviter.id,
        bonus: 0,
        leaves: 0,
        createdAt: now,
      },
    },
    { upsert: true }
  );

  return {
    code: usedInvite.code,
    inviterId: usedInvite.inviter.id,
    uses: usedInvite.uses || 0,
  };
}

async function markInviteLeave(member, client) {
  const joins = client.db.collection(INVITE_JOINS_COLLECTION);
  const stats = client.db.collection(INVITE_STATS_COLLECTION);

  const join = await joins.findOne({
    guildId: member.guild.id,
    memberId: member.id,
  });

  if (!join?.inviterId || join.leftAt) return null;

  await joins.updateOne(
    {
      guildId: member.guild.id,
      memberId: member.id,
    },
    {
      $set: {
        leftAt: Date.now(),
      },
    }
  );

  await stats.updateOne(
    {
      guildId: member.guild.id,
      userId: join.inviterId,
    },
    {
      $inc: {
        leaves: 1,
      },
    }
  );

  return join;
}

async function getInviteStats(client, guildId, userId) {
  return client.db.collection(INVITE_STATS_COLLECTION).findOne({
    guildId,
    userId,
  });
}

async function getInviteLeaderboard(client, guildId, limit = 10) {
  return client.db
    .collection(INVITE_STATS_COLLECTION)
    .find({ guildId })
    .sort({ total: -1, regular: -1, leaves: 1 })
    .limit(limit)
    .toArray();
}

module.exports = {
  cacheAllGuildInvites,
  cacheGuildInvites,
  getGuildInviteCache,
  getInviteLeaderboard,
  getInviteStats,
  inviteToRecord,
  markInviteLeave,
  trackMemberInvite,
};
