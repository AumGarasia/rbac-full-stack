import { ApiProperty } from "@nestjs/swagger";

export class UserDto {
    @ApiProperty() 
    id: string;

    @ApiProperty({ example: 'x@example.com' }) 
    email!: string;
    
    @ApiProperty({ required: false}) 
    name?: string | null;

    @ApiProperty({ enum: ['Viewer', 'Admin', 'Owner'] }) 
    role!: 'Viewer' | 'Admin' | 'Owner';
    
    @ApiProperty() 
    createdAt!: string;
}