import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as bcrypt from 'bcrypt';
import { User } from './user.entity';
import { Organization } from "../orgs/organization.entity";
import { Role } from "@secure-tasks/auth";

@Injectable()
export class UsersService{
    constructor(@InjectRepository(User) private repo: Repository<User>) {}

    async findByUsername(username: string)
    {
        return this.repo.findOne({ where: { username }});
    }

    async comparePassword(user: User, plain: string)
    {
        return bcrypt.compare(plain, user.passwordHash);
    }

    async createUser(username: string, password: string, role: Role, org: Organization)
    {
        const salt = await bcrypt.genSalt(Number(process.env.BCRYPT_ROUNDS ?? 10));
        const passwordHash = await bcrypt.hash(password, salt);
        return this.repo.save(
            this.repo.create({ username, passwordHash, role, org })
        );
    }

    async count()
    {
        return this.repo.count();
    }
}