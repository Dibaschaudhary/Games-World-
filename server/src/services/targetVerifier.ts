import { ReportTargetType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { NotFoundError } from '../utils/errors';

/**
 * Since Report.targetId is polymorphic (no database foreign key), verify that
 * the target Game, Comment, or User actually exists before saving a report.
 */
export async function assertReportTargetExists(
  targetType: ReportTargetType,
  targetId: string,
): Promise<void> {
  if (targetType === ReportTargetType.GAME) {
    const exists = await prisma.game.findUnique({ where: { id: targetId }, select: { id: true } });
    if (!exists) throw new NotFoundError('Reported game does not exist.');
    return;
  }

  if (targetType === ReportTargetType.COMMENT) {
    const exists = await prisma.comment.findUnique({ where: { id: targetId }, select: { id: true } });
    if (!exists) throw new NotFoundError('Reported comment does not exist.');
    return;
  }

  if (targetType === ReportTargetType.USER) {
    const exists = await prisma.user.findUnique({ where: { id: targetId }, select: { id: true } });
    if (!exists) throw new NotFoundError('Reported user does not exist.');
    return;
  }
}
