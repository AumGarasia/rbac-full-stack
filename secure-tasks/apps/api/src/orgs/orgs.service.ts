import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In } from "typeorm";
import { Organization } from "./organization.entity";

@Injectable()
export class OrgsService{
    constructor(@InjectRepository(Organization) private repo: Repository<Organization>) {}

    async ensure(name: string, parent?: Organization | null)
    {
        let org = await this.repo.findOne({ where: { name }});
        if (!org)
        {
            org = this.repo.create({ name, parent: parent ?? null });
            org = await this.repo.save(org);
        }
        return org;
    }

    async getChildrenOneLevel(orgId: string)
    {
        return this.repo.find({ where: { parent: { id: orgId}}});
    }

    async findByIds(ids: string[])
    {
        return this.repo.find({ where: {id: In(ids)}});
    }
}