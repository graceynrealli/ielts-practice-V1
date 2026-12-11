import { Controller, Get, NotFoundException, Param, Query } from "@nestjs/common";
import { trackSchema, type Lesson, type Roadmap } from "@ielts/shared";
import { parseBody } from "../auth/parse";
import { LessonsService } from "./lessons.service";

@Controller()
export class LessonsController {
  constructor(private readonly lessons: LessonsService) {}

  @Get("roadmap")
  roadmap(@Query("track") track: string | undefined): Roadmap {
    return this.lessons.roadmap(parseBody(trackSchema, track ?? "grammar"));
  }

  @Get("lessons/:slug")
  lesson(@Param("slug") slug: string): Lesson {
    const lesson = this.lessons.findBySlug(slug);
    if (!lesson) throw new NotFoundException("Lesson not found");
    return lesson;
  }
}
