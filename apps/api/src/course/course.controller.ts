import { Body, Controller, Get, HttpCode, Param, Post, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard, type AuthedRequest } from "../auth/jwt-auth.guard";
import { PermissionGuard, RequirePermission } from "../cms/permission.guard";
import { CourseService } from "./course.service";

const actor = (req: AuthedRequest): string => req.userId ?? "";

@Controller("course")
export class CourseController {
  constructor(private readonly course: CourseService) {}

  @Get("decks")
  decks() {
    return this.course.decks();
  }

  @Get("decks/:deckId")
  deck(@Param("deckId") deckId: string) {
    return this.course.deck(deckId);
  }

  @Get("lessons/:lessonId")
  lesson(@Param("lessonId") lessonId: string) {
    return this.course.lesson(lessonId);
  }
}

@Controller("me/course")
@UseGuards(JwtAuthGuard)
export class MeCourseController {
  constructor(private readonly course: CourseService) {}

  @Get()
  progress(@Req() req: AuthedRequest) {
    return this.course.progress(actor(req));
  }

  @Post(":lessonId/cards")
  @HttpCode(200)
  cards(@Req() req: AuthedRequest, @Param("lessonId") lessonId: string, @Body() body: unknown) {
    return this.course.cardsDone(actor(req), lessonId, body);
  }

  @Post(":lessonId/quiz")
  @HttpCode(200)
  quiz(@Req() req: AuthedRequest, @Param("lessonId") lessonId: string, @Body() body: unknown) {
    return this.course.quiz(actor(req), lessonId, body);
  }
}

/** FEAT-031. Uses the vocabulary permissions. */
@Controller("admin/course")
@UseGuards(JwtAuthGuard, PermissionGuard)
export class AdminCourseController {
  constructor(private readonly course: CourseService) {}

  @Get()
  @RequirePermission("vocab.read")
  decks() {
    return this.course.adminDecks();
  }

  @Get("lessons/:lessonId")
  @RequirePermission("vocab.read")
  lesson(@Param("lessonId") lessonId: string) {
    return this.course.adminLesson(lessonId);
  }

  @Get("decks/:deckId/export")
  @RequirePermission("vocab.read")
  export(@Param("deckId") deckId: string) {
    return this.course.exportDeck(deckId);
  }

  @Post("import")
  @HttpCode(200)
  @RequirePermission("vocab.read", "vocab.edit")
  import(@Req() req: AuthedRequest, @Body() body: unknown) {
    return this.course.import(actor(req), body);
  }

  @Post("decks/:deckId/publish")
  @HttpCode(200)
  @RequirePermission("vocab.read", "vocab.publish")
  publishDeck(@Req() req: AuthedRequest, @Param("deckId") deckId: string) {
    return this.course.publishDeck(actor(req), deckId);
  }

  @Post("lessons/:lessonId/submit")
  @HttpCode(200)
  @RequirePermission("vocab.read", "vocab.edit")
  submit(@Req() req: AuthedRequest, @Param("lessonId") lessonId: string, @Body() body: unknown) {
    return this.course.move(actor(req), lessonId, "submit", body);
  }

  @Post("lessons/:lessonId/publish")
  @HttpCode(200)
  @RequirePermission("vocab.read", "vocab.publish")
  publish(@Req() req: AuthedRequest, @Param("lessonId") lessonId: string, @Body() body: unknown) {
    return this.course.move(actor(req), lessonId, "publish", body);
  }

  @Post("lessons/:lessonId/hide")
  @HttpCode(200)
  @RequirePermission("vocab.read", "vocab.publish")
  hide(@Req() req: AuthedRequest, @Param("lessonId") lessonId: string, @Body() body: unknown) {
    return this.course.move(actor(req), lessonId, "hide", body);
  }
}
